// Road to Legend — 선수 카드 (v57): 입단·이적할 때마다 한 장 발급. 끌거나 터치해 3D로 돌려 보고(두께·베벨·각도에 따른 반사), 뒤집으면 그 구단에서의 기록
// 등급: 브론즈(OVR 64 이하) · 실버(65~74) · 골드(75~81) · 레어 골드(82~86) · 엘리트(87+) · 레전드 시즌(그 구단에서 리그·대륙 우승, 올해의 팀, 발롱도르 3위 안)
(function (G) {
'use strict';
const U = G.TCUI, C = G.TC, h = U.h;
const S = () => U.S();
const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const toast = (m, t) => U.toast && U.toast(m, t);
const TIERS = {
  bronze: { l: '브론즈', a: '#6b3f1f', b: '#d39a63', e: '#4a2a12', ink: '#2a1607', foil: .05 },
  silver: { l: '실버', a: '#6f7a86', b: '#eef2f6', e: '#4a525c', ink: '#18202a', foil: .1 },
  gold: { l: '골드', a: '#9c720c', b: '#f7de88', e: '#6b4c05', ink: '#2b1d00', foil: .3 },
  rare: { l: '레어 골드', a: '#7d5000', b: '#ffe596', e: '#5a3900', ink: '#241500', foil: .6 },
  elite: { l: '엘리트', a: '#0f131b', b: '#3c4258', e: '#06080c', ink: '#f4e3b0', foil: .85, dark: 1 },
  best: { l: '레전드 시즌', a: '#061a3d', b: '#2f76d8', e: '#030d20', ink: '#eaf2ff', foil: 1, dark: 1 }
};
const tierOf = (ovr, best) => best ? 'best' : ovr >= 87 ? 'elite' : ovr >= 82 ? 'rare' : ovr >= 75 ? 'gold' : ovr >= 65 ? 'silver' : 'bronze';
const today = s => s.w.cal ? s.w.cal.d : 0;
// v60: 카드는 입단·이적·임대·임대 복귀 때, 그리고 새 시즌마다 발급
const typeL = t => ({ loan: '임대', youth: '유스 입단', season: '시즌', back: '임대 복귀', renew: '재계약' })[t] || '입단';
const six0 = p => C.WC && C.WC.six ? C.WC.six(p).map(x => [x[0], Math.round(x[2])]) : [];
// ---------- 카드 목록 (S.wc.cards): 입단·이적할 때 그 순간의 능력치로 발급, 떠날 때 마지막 능력치를 남긴다 ----------
const snap = (S, o) => { const p = S.p, c = S.w.clubs[o.club] || {};
  return { id: 'c' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), d: today(S), y: S.w.year, club: o.club, clubName: c.name || '', type: o.type || 'transfer', fee: o.fee || 0, age: p.age, ovr: C.ovrOf(p), pos: p.pos, six: six0(p), img: null }; };
function backfill(S) {
  const L = [], J = (S.clubsJoined || []).filter(j => S.w.clubs[j.club]);
  J.forEach((j, i) => { const r = S.hist.find(x => x.y === j.y && x.club === j.club) || S.hist.find(x => x.y === j.y), age = r ? r.age : S.p.age, ov = r ? (r.ovr0 || r.ovr1) : C.ovrOf(S.p);
    const c = S.w.clubs[j.club]; L.push({ id: 'b' + i, d: j.d || (C.dayOf ? C.dayOf(j.y, 8, 1) : 0), y: j.y, club: j.club, clubName: c.name, type: j.type, fee: j.fee || 0, age, ovr: ov, pos: r ? r.pos : S.p.pos, six: null, img: null, old: 1 }); });
  for (let i = 0; i < L.length - 1; i++) { const nx = L[i + 1], r = S.hist.filter(x => x.club === L[i].club && x.y < nx.y).pop(); if (r) { L[i].ovr1 = r.ovr1; L[i].age1 = r.age; } }
  return L;
}
// v60: 이적시장 결정(시즌 전환) 뒤 — 구단이 바뀌었으면 입단 카드, 임대 복귀면 복귀 카드, 그대로면 새 시즌 카드
{ const GM = G.TCG, dw = GM && GM.decideWindow; if (dw) GM.decideWindow = function (S, d) { const before = S && S.car ? S.car.club : null, r = dw.apply(this, arguments);
  try { if (S && S.wc && S.car && S.car.club && S.car.status !== 'free' && S.phase !== 'window') { const k = d && d.kind, moved = S.car.club !== before;
    C.cardIssue(S, { club: S.car.club, type: k === 'back' ? 'back' : moved ? (S.car.status === 'loan' ? 'loan' : 'transfer') : 'season', fee: 0 }); } } catch (e) { console.error(e); }
  return r; }; }
C.cards = S => { const W = S && S.wc; if (!W) return []; if (!W.cards) W.cards = backfill(S); if (!W.cardRef) { W.cardRef = 1; for (const c of W.cards) if (c.imgSrc && c.imgSrc[0] !== '@' && c.imgSrc === S.p.photoSrc) c.imgSrc = '@src'; } return W.cards; }; // v73: 예전 카드가 원본 사진을 통째로 복사해 두던 것 정리
C.cardIssue = function (S, o) {
  if (!S || !S.wc || !o || !o.club) return null;
  if (!S.wc.cards) { const L0 = backfill(S); if (L0.length > 1 && L0[L0.length - 1].club === o.club) L0.pop(); S.wc.cards = L0; } // 이번 이동은 아래에서 새로 발급
  const L = C.cards(S), prev = L[L.length - 1];
  if (prev && prev.club === o.club && today(S) - prev.d < 3) return prev;
  if (o.type === 'season' && prev && prev.club === o.club && (today(S) - prev.d < 60 || prev.y === S.w.year)) return prev; // v60: 시즌 카드는 그 시즌에 이미 받았으면 생략
  if (prev && prev.ovr1 == null) { prev.ovr1 = C.ovrOf(S.p); prev.six1 = six0(S.p); prev.age1 = S.p.age; prev.d1 = today(S); }
  const c = snap(S, o); L.push(c); if (L.length > 40) L.splice(0, L.length - 40);
  if (C.TX && C.TX.inbox) C.TX.inbox(S, { k: 'card', t: `${c.clubName} ${typeL(o.type)} 카드가 발급됐습니다`, go: 'card', ci: c.id });
  return c;
};
// 그 카드 기간(입단 ~ 다음 카드)의 그 구단 기록
function stintStats(s, card, next) {
  const t = { apps: 0, goals: 0, assists: 0, min: 0, rs: 0, rn: 0, motm: 0 }, d0 = card.d || 0, d1 = next ? next.d : 1e9, y0 = card.y, y1 = next ? next.y : 1e9;
  const add = (x, cl) => { if (!x.p || x.c === 'nt' || x.c === 'ntY' || x.c === 'youth' || cl !== card.club) return; if (x.d != null && (x.d < d0 || x.d >= d1)) return; t.apps++; t.goals += x.g || 0; t.assists += x.a || 0; t.min += x.mi || 0; if (x.r) { t.rs += x.r; t.rn++; } if (x.mo) t.motm++; };
  for (const r of s.hist) { if (!r.log || r.y < y0 || r.y > y1) continue; for (const x of r.log) add(x, x.cl || r.club); }
  if (s.ss && !next) for (const m of s.ss.matches) add({ p: m.played, c: m.comp, d: m.d, g: m.played ? m.st.goals : 0, a: m.played ? m.st.assists : 0, mi: m.played ? (m.st.min || m.min || 0) : 0, r: m.rating, mo: m.motm }, m.club || s.ss.club);
  const tro = [], aw = []; let ballon = 0;
  for (const r of s.hist) { if (r.y < y0 || r.y > y1 || r.club !== card.club) continue; tro.push(...(r.trophies || [])); aw.push(...(r.awards || [])); if (r.ballon && (!ballon || r.ballon < ballon)) ballon = r.ballon; }
  t.rating = t.rn ? t.rs / t.rn : 0; return { t, tro, aw, ballon };
}
function photoAt(s, age, club) { const H = (s.p.photoHist || []).filter(e => e.th || e.full || e.md); if (!H.length || age == null) return s.p.photo || null; const pick = L => L.filter(e => e.age <= age).sort((a, b) => a.age - b.age).pop(); const c = (club && pick(H.filter(e => e.club === club))) || pick(H); return c ? (c.md || c.full || c.th) : (s.p.photo || H[0].th); } // v60: 그 카드의 구단·나이에 맞는 사진
U.cardData = function (s, i) {
  const L = C.cards(s); if (!L.length) return null; i = i == null || i < 0 ? L.length - 1 : i; const card = L[i]; if (!card) return null;
  const now = i === L.length - 1 && card.club === s.car.club, next = L[i + 1], st = stintStats(s, card, next), cl = s.w.clubs[card.club] || {};
  const ovr = now ? C.ovrOf(s.p) : card.ovr1 != null ? card.ovr1 : card.ovr, six = now ? six0(s.p) : card.six1 || card.six || six0(s.p).map(([k, v]) => [k, Math.round(v - (C.ovrOf(s.p) - ovr))]);
  // v59: 레전드 시즌은 내 활약이 뚜렷할 때만 — 발롱도르 3위 안, 올해의 팀·MVP·득점왕, 또는 리그·대륙 우승 + 그 구단에서 20경기 이상·평점 7.0 이상
  const best = (st.ballon && st.ballon <= 3) || st.aw.some(x => ['tots', 'mvp', 'boot'].includes(x.k)) || (st.tro.some(x => ['league', 'cont'].includes(x.k)) && st.t.apps >= 20 && st.t.rating >= 7) ? 1 : 0;
  // v73: 날짜(년.월) 대신 시즌으로
  const D = { i, n: L.length, now, card, label: seasonL(card.y), age: now ? s.p.age : card.age1 || card.age, ovr, ovr0: card.ovr, pos: now ? s.p.pos : card.pos, club: card.club, clubName: cl.name || card.clubName, c1: cl.c1, c2: cl.c2, lgName: (s.w.lg[cl.lg] || {}).name || '',
    six, t: st.t, tro: st.tro, aw: st.aw, ballon: st.ballon, best, type: card.type, fee: card.fee, photo: card.img || (now ? (s.p.photoSrc || s.p.photo) : photoAt(s, card.age1 || card.age, card.club)), value: now ? s.value : null };
  D.cut = !!(card.img && (card.imgCut || card.imgA)) || isAlphaUrl(D.photo); return D;
};
const nm = s => String(s.p.name || '').toUpperCase();
const seasonL = y => C.wLabel ? C.wLabel(y) : `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
const isAlphaUrl = u => typeof u === 'string' && /^data:image\/(png|webp)/.test(u); // v73: 투명 배경 사진은 가장자리를 흐리지 않는다 (네모 테두리 방지)
const trTxt = x => typeof x === 'string' ? x : (x.t || x.n || x.name || '');
// 카드 외곽선(베벨): 바깥은 빛을 받는 쪽이 밝고 반대쪽이 어두운 그라데이션, 안쪽은 얇은 금속선
const SHAPE = '39.2,0 240.8,0 280,28.3 280,355.5 140,404 0,355.5 0,28.3';
const INNER = '43,9 237,9 271,33 271,350 140,393 9,350 9,33';
let gid = 0;
function frame() {
  const k = 'pcg' + (++gid);
  const el = document.createElement('div'); el.className = 'pcframe';
  el.innerHTML = `<svg viewBox="0 0 280 404" preserveAspectRatio="none" aria-hidden="true"><defs>
<linearGradient id="${k}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".45" stop-color="#fff" stop-opacity=".12"/><stop offset=".55" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient>
<linearGradient id="${k}b" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs>
<polygon points="${SHAPE}" fill="none" stroke="url(#${k}a)" stroke-width="9"/><polygon points="${INNER}" fill="none" stroke="url(#${k}b)" stroke-width="2.2"/><polygon points="${INNER}" fill="none" stroke="var(--pi)" stroke-opacity=".28" stroke-width=".8" transform="translate(140 202) scale(.965) translate(-140 -202)"/></svg>`;
  return el;
}
const layers = () => [h('div', { class: 'pcbg' }), h('div', { class: 'pcglow' }), h('div', { class: 'pcfoil' }), h('div', { class: 'pcglare' }), frame()];
// v73: 앞면 — OVR·포지션을 붙이고, 능력치는 아래 한 줄(라벨 위·숫자 아래), 바닥은 등급(또는 특별 카드 이름)·시즌
function front(s, D, T) {
  const cl = s.w.clubs[D.club];
  return h('div', { class: 'pcf pcface' }, ...layers().slice(0, 2),
    D.sp ? h('div', { class: 'pcrib' }, D.sp.en) : null,
    h('div', { class: 'pcph' + (D.cut ? ' cut' : '') }, D.photo ? h('img', { src: D.photo, alt: '', draggable: 'false' }) : h('div', { class: 'pcsil' }, String(s.p.name || '?').slice(0, 1))),
    h('div', { class: 'pcl' }, h('b', { class: 'pcovr' }, String(D.ovr)), h('span', { class: 'pcpos' }, D.pos), h('i', { class: 'pcsep' }),
      h('span', { class: 'pcflag' }, U.flag ? U.flag(s.p.nat, 38) : null), cl && U.crest ? h('span', { class: 'pccrest' }, U.crest(cl, 42)) : null),
    h('div', { class: 'pcname' }, nm(s)),
    h('div', { class: 'pcsix' }, ...D.six.map(([k, v]) => h('div', null, h('span', null, k), h('b', null, String(Math.round(v)))))),
    h('div', { class: 'pcfoot' }, h('span', null, D.sp ? D.sp.ko : T.l), h('i'), h('span', null, D.label)),
    ...layers().slice(2));
}
// 뒷면 — 나이를 함께 적고, 입단·떠날 때 OVR 줄은 없앤다 (시즌마다 카드가 나오므로)
function back(s, D, T) {
  const t = D.t || {}, rows = [['경기', t.apps || 0], ['골', t.goals || 0], ['도움', t.assists || 0], ['평균 평점', t.rating ? t.rating.toFixed(2) : '-'], ['출전 시간', `${(t.min || 0).toLocaleString()}분`], ['경기 최우수', t.motm || 0]];
  const tro = (D.tro || []).map(trTxt).filter(Boolean), aw = (D.aw || []).map(trTxt).filter(Boolean);
  const join = D.sp ? `${D.label} · ${D.age}세` : `${D.label} ${typeL(D.type)} · ${D.age}세${D.fee ? ` · 이적료 ${C.fmtEUR(D.fee)}` : ''}`;
  return h('div', { class: 'pcb pcface' }, ...layers().slice(0, 2),
    h('div', { class: 'pcbh' }, cl0(s, D), h('b', null, D.sp ? D.sp.t : (D.clubName || '')), h('span', null, D.sp ? `${D.clubName || ''} · ${join}` : join)),
    h('div', { class: 'pcbst' }, ...rows.map(([k, v]) => h('div', null, h('span', null, k), h('b', null, String(v))))),
    h('div', { class: 'pcbx' }, D.sp && D.sp.v ? h('div', null, D.sp.v) : null, D.ballon ? h('div', null, `발롱도르 ${D.ballon}위`) : null,
      ...tro.slice(0, 4).map(x => h('div', null, '🏆 ' + x)), tro.length > 4 ? h('div', null, `외 우승 ${tro.length - 4}회`) : null, ...aw.slice(0, 3).map(x => h('div', null, '★ ' + x)), D.value ? h('div', null, `이적 가치 ${C.fmtEUR(D.value)}`) : null),
    h('div', { class: 'pcfoot' }, h('span', null, nm(s)), h('i'), h('span', null, `${D.i + 1} / ${D.n}`)),
    ...layers().slice(2));
}
const cl0 = (s, D) => { const c = s.w.clubs[D.club]; return c && U.crest ? h('span', { class: 'pcbcrest' }, U.crest(c, 44)) : null; };
// 두께: 같은 모양 판을 앞뒤 사이에 겹쳐 쌓는다
// v61: 두께는 일정한 판이 아니라 모서리가 둥글게 깎인 단면 — 가운데가 가장 넓고 앞뒤 면 쪽으로 갈수록 안으로 들어간다(경사).
//  조각마다 크기·밝기를 다르게: 앞쪽 경사면은 빛을 받아 밝고, 뒤쪽은 어둡다
const TH = 4.4, EDGE = (() => { const A = [], n = 10; for (let i = -n; i <= n; i++) { const u = Math.abs(i) / n, z = i / n * TH * .985, sc = 1 - .03 * Math.pow(u, 2.2), br = (.58 + .5 * Math.cos(u * Math.PI / 2)) * (i > 0 ? 1.08 : i < 0 ? .86 : 1); A.push([z, sc, br]); } return A; })();
U.card3d = function (s, D, opt) {
  opt = opt || {};
  const tk = tierOf(D.ovr, D.best), T = D.sp ? D.sp.th : TIERS[tk];
  const card = h('div', { class: 'pc3' + (T.dark ? ' dark' : '') + (D.sp ? ' sp ' + D.sp.cls : ' t-' + tk), style: Object.assign({ '--pa': T.a, '--pb': T.b, '--pe': T.e, '--pi': T.ink, '--foil': T.foil, '--cc': D.c1 || '#3987e5' }, D.sp ? { '--spbg': T.bg } : {}) },
    ...EDGE.map(([z, sc, br]) => h('div', { class: 'pcedge', style: { transform: `translateZ(${z.toFixed(2)}px) scale(${sc.toFixed(4)})`, filter: `brightness(${br.toFixed(3)})` } })), front(s, D, T), back(s, D, T));
  const stage = h('div', { class: 'pcstage' }, card);
  let ry = opt.ry || 0, rx = 0, vy = 0, drag = null, raf = 0, hov = null, tgt = ry;
  const apply = () => {
    card.style.transform = `rotateX(${rx}deg) rotateY(${ry}deg)`; const a = ((ry % 360) + 360) % 360; card.classList.toggle('flipped', a > 90 && a < 270);
    // 각도에 따라 빛이 훑고 지나간다: 회전량으로 반사 위치·세기를 정한다
    const sy = Math.sin(ry * Math.PI / 180), gx = hov ? hov[0] : 50 + sy * 70 - rx * .4, gy = hov ? hov[1] : 40 - rx * 2.2;
    card.style.setProperty('--fx', gx + '%'); card.style.setProperty('--fy', gy + '%');
    card.style.setProperty('--gl', (0.25 + Math.min(.75, Math.abs(sy) * .9 + Math.abs(rx) / 40 + (hov ? .35 : 0))).toFixed(3));
    card.style.setProperty('--sh', `${(-sy * 18 - (hov ? (hov[0] - 50) / 6 : 0)).toFixed(1)}px`);
  };
  const loop = () => { raf = 0; if (drag) return;
    const trx = hov ? hov[3] : 0, d2 = tgt - ry; ry += d2 * .11; rx += (trx - rx) * .15; apply();
    if (Math.abs(d2) > .08 || Math.abs(rx - trx) > .08) raf = requestAnimationFrame(loop); else { ry = tgt; apply(); } };
  const kick = () => { if (!raf) raf = requestAnimationFrame(loop); };
  stage.addEventListener('pointerdown', e => { drag = { x: e.clientX, y: e.clientY, ry, rx, t: performance.now(), lx: e.clientX }; try { stage.setPointerCapture(e.pointerId); } catch (er) { /* */ } vy = 0; card.classList.add('drag'); });
  stage.addEventListener('pointermove', e => {
    const b = stage.getBoundingClientRect(), px = (e.clientX - b.left) / b.width, py = (e.clientY - b.top) / b.height;
    if (drag) { ry = drag.ry + (e.clientX - drag.x) * .55; rx = clamp(drag.rx - (e.clientY - drag.y) * .3, -30, 30); const now = performance.now(); vy = (e.clientX - drag.lx) * .55 * Math.min(1, 16 / Math.max(1, now - drag.t)); drag.t = now; drag.lx = e.clientX; hov = null; apply(); return; }
    if (e.pointerType === 'mouse') { hov = [px * 100, py * 100, 0, (py - .5) * -18]; tgt = Math.round(ry / 180) * 180 + (px - .5) * 22 * (Math.round(ry / 180) % 2 ? -1 : 1); kick(); }
  });
  const up = () => { if (!drag) return; drag = null; card.classList.remove('drag'); const extra = Math.abs(vy) > 14 ? 360 : 0;
    tgt = Math.abs(vy) > 1.5 ? (vy > 0 ? Math.ceil(ry / 180) * 180 + extra : Math.floor(ry / 180) * 180 - extra) : Math.round(ry / 180) * 180; kick(); };
  stage.addEventListener('pointerup', up); stage.addEventListener('pointercancel', up);
  stage.addEventListener('pointerleave', () => { if (!drag) { hov = null; tgt = Math.round(ry / 180) * 180; kick(); } });
  stage.addEventListener('dblclick', () => stage._flip());
  stage._flip = () => { tgt = Math.round(ry / 180) * 180 + 180; kick(); };
  stage._spin = () => { tgt = (Math.floor(ry / 360) + 2) * 360; kick(); };
  apply();
  return stage;
};
// ---------- 카드 사진 편집 (카드마다 따로): 지금 사진·사진 기록·새 사진 중 고르고, 위치·확대·밝기 맞추기 ----------
const loadImg = src => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = src; });
const pickFile = () => new Promise(res => { const inp = h('input', { type: 'file', accept: 'image/*', style: { display: 'none' } }); inp.onchange = () => { const f = inp.files && inp.files[0]; if (!f) return res(null); const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(f); }; document.body.append(inp); inp.click(); setTimeout(() => inp.remove(), 60000); });
// v58: 흰색·단색 배경 지우기 — 가장자리에서 시작해 배경색과 비슷한 픽셀을 지우고(채우기), 경계는 부드럽게
function cutBg(im, tol) {
  const M = 1200, sc = Math.min(1, M / Math.max(im.naturalWidth || im.width, im.naturalHeight || im.height)), W = Math.max(1, Math.round((im.naturalWidth || im.width) * sc)), H = Math.max(1, Math.round((im.naturalHeight || im.height) * sc));
  const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const x = cv.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0, W, H);
  const D = x.getImageData(0, 0, W, H), P = D.data, N = W * H;
  // 배경색: 가장자리 픽셀의 중앙값
  // v73: 가장자리 바로 바깥 1~몇 px에 테두리(액자선·압축 잡티)가 있는 사진이 많아, 조금 안쪽 띠에서 배경색을 잰다
  const K = Math.max(2, Math.round(Math.min(W, H) * .012));
  const bd = []; const pushPx = i => bd.push([P[i * 4], P[i * 4 + 1], P[i * 4 + 2]]);
  for (let X = K; X < W - K; X += 2) { pushPx(K * W + X); pushPx((H - 1 - K) * W + X); } for (let Y = K; Y < H - K; Y += 2) { pushPx(Y * W + K); pushPx(Y * W + W - 1 - K); }
  const med = k => { const a = bd.map(c => c[k]).sort((m, n) => m - n); return a[a.length >> 1]; }, bg = [med(0), med(1), med(2)];
  const dist = i => { const r = P[i * 4] - bg[0], g = P[i * 4 + 1] - bg[1], b = P[i * 4 + 2] - bg[2]; return Math.sqrt(r * r * .3 + g * g * .59 + b * b * .11) * 1.7; };
  const T = tol || 40, mark = new Uint8Array(N), q = new Int32Array(N); let qh = 0, qt = 0;
  const seed = i => { if (!mark[i] && dist(i) <= T) { mark[i] = 1; q[qt++] = i; } };
  for (let k = 0; k <= K; k++) { for (let X = 0; X < W; X++) { seed(k * W + X); seed((H - 1 - k) * W + X); } for (let Y = 0; Y < H; Y++) { seed(Y * W + k); seed(Y * W + W - 1 - k); } }
  // 가장자리 띠는 배경과 이어져 있으면(바로 안쪽이 배경) 색이 달라도 지운다 — 네모난 테두리가 남지 않게
  for (let k = 0; k < K; k++) { for (let X = 0; X < W; X++) { const t = k * W + X, b = (H - 1 - k) * W + X; if (!mark[t] && mark[(K) * W + X]) { mark[t] = 1; } if (!mark[b] && mark[(H - 1 - K) * W + X]) { mark[b] = 1; } } for (let Y = 0; Y < H; Y++) { const l = Y * W + k, r = Y * W + W - 1 - k; if (!mark[l] && mark[Y * W + K]) mark[l] = 1; if (!mark[r] && mark[Y * W + W - 1 - K]) mark[r] = 1; } }
  while (qh < qt) { const i = q[qh++], X = i % W, Y = (i / W) | 0; if (X > 0) seed(i - 1); if (X < W - 1) seed(i + 1); if (Y > 0) seed(i - W); if (Y < H - 1) seed(i + W); }
  let cut = 0;
  for (let i = 0; i < N; i++) { if (mark[i]) { P[i * 4 + 3] = 0; cut++; continue; }
    const X = i % W, Y = (i / W) | 0, nb = (X > 0 && mark[i - 1]) || (X < W - 1 && mark[i + 1]) || (Y > 0 && mark[i - W]) || (Y < H - 1 && mark[i + W]);
    if (nb) { const a = Math.max(0, Math.min(1, (dist(i) - T * .55) / (T * .9))); P[i * 4 + 3] = Math.round(P[i * 4 + 3] * a); } }
  x.putImageData(D, 0, 0); cv._cut = cut / N; return cv;
}
// v61: 사람 실루엣 (머리·귀·턱·목·승모근·어깨·가슴) — 사진 칸(178×196) 기준 배치
const SIL = 'M50 6C38.5 6 31 14.5 30.6 26.2c-.2 4.4.4 8.6 1.4 12.2-1.9.2-3.1 1.9-2.8 4.4.4 3.6 2 7 4.3 7.8.9 5.6 3.4 10.4 7 13.5v7.6c-2.6 2.7-7.5 4.6-14.2 6.4C14.6 81.2 7.8 85.6 5.4 93.4 3.4 100 2.6 112 2.4 126h95.2c-.2-14-1-26-3-32.6-2.4-7.8-9.2-12.2-20.9-15.3-6.7-1.8-11.6-3.7-14.2-6.4v-7.6c3.6-3.1 6.1-7.9 7-13.5 2.3-.8 3.9-4.2 4.3-7.8.3-2.5-.9-4.2-2.8-4.4 1-3.6 1.6-7.8 1.4-12.2C69 14.5 61.5 6 50 6Z';
const SILP = { upper: { s: 1.25, x: 26.5, y: 40 }, bust: { s: 1.78, x: 0, y: 16 }, face: { s: 3.1, x: -66, y: 6 } };
function silSvg(k) { const P = SILP[k] || SILP.bust; return `<svg viewBox="0 0 178 196" preserveAspectRatio="none"><g transform="translate(${P.x} ${P.y}) scale(${P.s})"><path d="${SIL}" fill="rgba(255,255,255,.10)" stroke="rgba(255,255,255,.85)" stroke-width="${(1.1 / P.s).toFixed(2)}" stroke-dasharray="${(3 / P.s).toFixed(2)} ${(2.4 / P.s).toFixed(2)}"/><line x1="36" x2="64" y1="34" y2="34" stroke="rgba(240,195,80,.9)" stroke-width="${(.8 / P.s).toFixed(2)}"/><line x1="50" x2="50" y1="10" y2="62" stroke="rgba(240,195,80,.55)" stroke-width="${(.6 / P.s).toFixed(2)}"/></g></svg>`; }
// v73: 카드 사진의 원본은 이미 저장된 사진(원본·사진 기록)이면 그 이름만 적는다 — 카드마다 같은 큰 사진을 다시 저장하지 않게. 새로 올린 사진만 줄여서(긴 변 1000px) 보관
const shrink = (u, M) => new Promise(res => { const im = new Image(); im.onload = () => { const k = Math.min(1, M / Math.max(im.naturalWidth, im.naturalHeight)); if (k >= 1 && u.length < 450000) return res(u); const c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); res(U.encImg ? U.encImg(c, .88) : c.toDataURL('image/jpeg', .88)); }; im.onerror = () => res(u); im.src = u; });
const srcRef = (s, u) => { if (!u) return null; if (u === s.p.photoSrc) return '@src'; if (u === s.p.photo) return '@photo'; const e = (s.p.photoHist || []).find(x => x.md === u || x.cr === u || x.th === u); if (e) return '@h:' + e.id + ':' + (e.md === u ? 'md' : e.cr === u ? 'cr' : 'th'); return u.length < 450000 ? u : null; };
const srcOf = (s, r) => { if (!r) return null; if (r === '@src') return s.p.photoSrc || null; if (r === '@photo') return s.p.photo || null; if (r.startsWith('@h:')) { const [, id, k] = r.split(':'); const e = (s.p.photoHist || []).find(x => x.id === id); return e ? (e[k] || e.md || e.cr || e.th) : null; } return r; };
U.cardPhoto = function (ci, after) {
  const s = S(), L = C.cards(s), card = ci && typeof ci === 'object' ? ci : L[ci]; if (!card) return; // v73: 특별 카드는 카드 객체를 직접 받는다
  const srcs = []; if (s.p.photoSrc) srcs.push(['원본 사진', s.p.photoSrc]); if (s.p.photo) srcs.push(['프로필 사진', s.p.photo]); for (const e of (s.p.photoHist || []).slice().reverse()) if (e.md || e.full || e.th) srcs.push([`${e.age}세${e.md || e.full ? '' : ' (작은 사진)'}`, e.md || e.full || e.th]); // v61: 중간 해상도 우선
  const W = 178, H = 196, K = 3; // 카드 사진 칸 (고해상도 화면을 위해 3배로 저장)
  let src = srcOf(s, card.imgSrc) || (srcs.length ? srcs[0][1] : null), im = null, cutIm = null, z = card.imgZ || 1, ox = card.imgX || 0, oy = card.imgY || 0, br = card.imgB || 100, bw = card.imgG || 0, cut = !!card.imgCut, tol = card.imgT || 40;
  return U.overlay(close => {
    const cv = h('canvas', { width: W * K, height: H * K, class: 'pcedcv' }), x = cv.getContext('2d'), info = h('small', { class: 'mute pcedinfo' });
    // v61: 맞추기 가이드 — 사람 실루엣을 겹쳐 놓고 얼굴·어깨 위치를 카드마다 똑같이 맞춘다 (상반신·어깨·얼굴 3가지)
    let gk = U.st.pcGuide || 'off'; const guide = h('div', { class: 'pcguide' }), glines = h('div', { class: 'pcglines' }), gwrap = h('div', { class: 'pcedwrap' }, cv, guide, glines);
    // v73: 직접 만드는 가이드 선 — 위·왼쪽 눈금자에서 끌어 오면 선이 생기고, 선을 끌어 옮기거나 사진 밖으로 끌어내면 지운다. 모든 카드에 같이 쓴다 (s.p.cardGuides)
    const GL = s.p.cardGuides = s.p.cardGuides || [];
    const drawLines = () => { glines.replaceChildren(...GL.map((g, i) => { const el = h('div', { class: 'pcgl ' + g.o, style: g.o === 'h' ? { top: (g.p * 100) + '%' } : { left: (g.p * 100) + '%' } }, h('span', null, Math.round(g.p * 100) + '%')); el.addEventListener('pointerdown', e => { e.stopPropagation(); e.preventDefault(); dragG(e, i); }); return el; })); };
    const posOf = (e, o) => { const r = gwrap.getBoundingClientRect(); return o === 'h' ? (e.clientY - r.top) / r.height : (e.clientX - r.left) / r.width; };
    const dragG = (e, i) => { const g = GL[i], tgt = e.currentTarget || e.target; try { tgt.setPointerCapture(e.pointerId); } catch (er) { /* */ }
      const mv = ev => { g.p = Math.round(posOf(ev, g.o) * 1000) / 1000; const el = glines.children[i]; if (el) { el.style[g.o === 'h' ? 'top' : 'left'] = (clamp(g.p, -.06, 1.06) * 100) + '%'; el.firstChild.textContent = g.p < -.02 || g.p > 1.02 ? '지우기' : Math.round(g.p * 100) + '%'; el.classList.add('drag'); el.classList.toggle('del', g.p < -.02 || g.p > 1.02); } }; // 다시 그리면 포인터 캡처가 끊기므로 그 선만 옮긴다
      const up = () => { tgt.removeEventListener('pointermove', mv); tgt.removeEventListener('pointerup', up); tgt.removeEventListener('pointercancel', up); if (g.p < -.02 || g.p > 1.02) GL.splice(GL.indexOf(g), 1); else g.p = clamp(g.p, 0, 1); drawLines(); U.save && U.save(); };
      tgt.addEventListener('pointermove', mv); tgt.addEventListener('pointerup', up); tgt.addEventListener('pointercancel', up); };
    const ruler = o => { const el = h('div', { class: 'pcrul ' + o, title: o === 'h' ? '아래로 끌면 가로 가이드' : '오른쪽으로 끌면 세로 가이드' }); el.addEventListener('pointerdown', e => { e.preventDefault(); if (GL.length >= 12) return toast('가이드는 12개까지 만들 수 있습니다.'); GL.push({ o, p: Math.max(0, posOf(e, o)) }); drawLines(); dragG(Object.assign({}, e, { currentTarget: el, target: el, pointerId: e.pointerId, clientX: e.clientX, clientY: e.clientY }), GL.length - 1); }); return el; };
    const gbox = h('div', { class: 'pcgbox' }, h('i', { class: 'pcrulc', title: '가이드 모두 지우기', onclick: () => { GL.length = 0; drawLines(); U.save && U.save(); } }, '×'), ruler('h'), ruler('v'), gwrap);
    setTimeout(drawLines, 0);
    const drawGuide = () => { guide.innerHTML = gk === 'off' ? '' : silSvg(gk); gbtn.forEach(b => b.classList.toggle('on', b.dataset.k === gk)); };
    const gbtn = [['off', '실루엣 없음'], ['upper', '상반신'], ['bust', '어깨'], ['face', '얼굴']].map(([k, l]) => h('button', { class: 'btn sm ghost', 'data-k': k, onclick: () => { gk = U.st.pcGuide = k; drawGuide(); } }, l));
    setTimeout(drawGuide, 0);
    const paint = (ctx, k, show) => { ctx.clearRect(0, 0, W * k, H * k);
      if (show) { const g = 12 * k; for (let yy = 0; yy < H * k; yy += g) for (let xx = 0; xx < W * k; xx += g) { ctx.fillStyle = ((xx + yy) / g) % 2 ? '#2a303b' : '#20252e'; ctx.fillRect(xx, yy, g, g); } }
      const I = cut && cutIm ? cutIm : im; if (!I) return; const iw = I.naturalWidth || I.width, ih = I.naturalHeight || I.height, base = Math.max(W / iw, H / ih), w = iw * base * z, hh = ih * base * z;
      ctx.filter = `brightness(${br}%) grayscale(${bw}%)`; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(I, ((W - w) / 2 + ox) * k, ((H - hh) / 2 + oy) * k, w * k, hh * k); ctx.filter = 'none'; };
    const draw = () => paint(x, K, true);
    const mkCut = () => { cutIm = null; if (!cut || !im) { info.textContent = im ? `원본 ${im.naturalWidth}×${im.naturalHeight}px${Math.max(im.naturalWidth, im.naturalHeight) < 500 ? ' · 작은 사진이라 흐릴 수 있습니다' : ''}` : ''; return; }
      try { cutIm = cutBg(im, tol); info.textContent = `배경 ${Math.round(cutIm._cut * 100)}% 지움${cutIm._cut < .05 ? ' · 배경이 단색이 아니면 잘 지워지지 않습니다' : ''}`; } catch (e) { cutIm = null; info.textContent = '이 사진은 배경을 지울 수 없습니다.'; } };
    const use = async (u, keep) => { src = u; im = u ? await loadImg(u) : null; if (!keep) { z = 1; ox = 0; oy = 0; zr.value = 1; } mkCut(); draw(); };
    let dg = null;
    cv.addEventListener('pointerdown', e => { dg = { x: e.clientX, y: e.clientY, ox, oy }; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ } });
    cv.addEventListener('pointermove', e => { if (!dg) return; const r = cv.getBoundingClientRect(), f = W / r.width; ox = dg.ox + (e.clientX - dg.x) * f; oy = dg.oy + (e.clientY - dg.y) * f; draw(); });
    cv.addEventListener('pointerup', () => { dg = null; }); cv.addEventListener('pointercancel', () => { dg = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); z = clamp(z * (e.deltaY < 0 ? 1.06 : 1 / 1.06), 1, 4); zr.value = z; draw(); }, { passive: false });
    const zr = h('input', { type: 'range', min: 1, max: 4, step: .01, value: z, oninput: e => { z = +e.target.value; draw(); } });
    const brr = h('input', { type: 'range', min: 60, max: 140, step: 1, value: br, oninput: e => { br = +e.target.value; draw(); } });
    const bwr = h('input', { type: 'range', min: 0, max: 100, step: 1, value: bw, oninput: e => { bw = +e.target.value; draw(); } });
    const tr = h('input', { type: 'range', min: 12, max: 90, step: 1, value: tol, disabled: cut ? null : true, onchange: e => { tol = +e.target.value; mkCut(); draw(); } });
    const cb = h('input', { type: 'checkbox', checked: cut ? true : null, onchange: e => { cut = e.target.checked; tr.disabled = !cut; mkCut(); draw(); } });
    const pick = h('div', { class: 'pcedsrc' }, ...srcs.slice(0, 12).map(([l, u]) => h('button', { class: 'pcedth', title: l, onclick: () => use(u) }, h('img', { src: u, alt: '' }), h('small', null, l))),
      h('button', { class: 'pcedth up', onclick: async () => { const u = await pickFile(); if (u) use(await shrink(u, 1000)); } }, h('i', null, '+'), h('small', null, '새 사진')));
    // v73: 앨범 사진도 고를 수 있다 (고르면 긴 변 1000px로 줄여 카드에 씀)
    if (U.albumList) for (const e of U.albumList(s).slice(-12).reverse()) { const im0 = h('img', { alt: '' }); U.albumThumb(s, e.id).then(u => { if (u) im0.src = u; }); pick.insertBefore(h('button', { class: 'pcedth', title: `앨범 · ${e.cap || e.age + '세'}`, onclick: async () => { const u = await U.albumFull(s, e.id); if (u) use(await shrink(u, 1000)); } }, im0, h('small', null, `앨범 ${e.age}세`)), pick.lastChild); }
    const save = () => { const out = document.createElement('canvas'); out.width = W * K; out.height = H * K; paint(out.getContext('2d'), K, false); let url = null;
      let alpha = cut; if (!alpha) { try { const d = out.getContext('2d').getImageData(0, 0, out.width, out.height).data; for (let i = 3; i < d.length; i += 4 * 97) if (d[i] < 250) { alpha = true; break; } } catch (e) { /* */ } } // v73: 투명 배경 사진은 JPEG로 바꾸면 검은 네모가 생긴다
      try { url = alpha ? out.toDataURL('image/webp', .92) : out.toDataURL('image/jpeg', .9); if (alpha && !/^data:image\/webp/.test(url)) url = out.toDataURL('image/png'); } catch (e) { toast('이 사진은 쓸 수 없습니다.'); return; }
      Object.assign(card, { img: im ? url : null, imgSrc: srcRef(s, src), imgZ: z, imgX: ox, imgY: oy, imgB: br, imgG: bw, imgCut: cut ? 1 : 0, imgA: alpha ? 1 : 0, imgT: tol }); U.save && U.save(); toast('카드 사진을 바꿨습니다.'); close(); after && after(); };
    setTimeout(() => use(src, true), 0);
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '카드 사진 편집'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, `${card.clubName || ''} 카드`)),
      h('div', { class: 'body pcedbody' }, h('div', { class: 'pcedl' }, gbox, h('small', { class: 'mute' }, '눈금자(위·왼쪽)를 끌어 가이드 선을 만들고, 선을 끌어 옮기거나 밖으로 끌어내 지웁니다. 가이드는 모든 카드에 똑같이 보입니다.'), h('div', { class: 'pcgbtn' }, h('small', { class: 'mute' }, '실루엣'), ...gbtn), info, h('small', { class: 'mute' }, '끌어서 위치 · 휠·슬라이더로 확대. 실루엣에 얼굴·어깨를 맞추면 카드마다 위치가 같아집니다. 이 카드에만 적용됩니다.')),
        h('div', { class: 'pcedr' }, h('div', { class: 'pcedh' }, '사진 고르기'), pick,
          h('label', { class: 'pcedck' }, cb, h('span', null, '배경 지우기 (흰색·단색 배경)')), h('label', { class: 'pcedrg' }, h('span', null, '세기'), tr),
          h('label', { class: 'pcedrg' }, h('span', null, '확대'), zr), h('label', { class: 'pcedrg' }, h('span', null, '밝기'), brr), h('label', { class: 'pcedrg' }, h('span', null, '흑백'), bwr),
          h('div', { class: 'pcedact' }, h('button', { class: 'btn sm', onclick: save }, '저장'), card.img ? h('button', { class: 'btn sm ghost', onclick: () => { Object.assign(card, { img: null, imgSrc: null }); U.save && U.save(); close(); after && after(); } }, '기본 사진으로') : null, h('button', { class: 'btn sm ghost', onclick: () => close() }, '취소'))))];
  }, { cls: 'pcedbox' });
};
// ---------- v73 특별 카드: 우승·수상마다 한 장 — 종류마다 고유한 디자인, 눌러서 3D로 보고 사진도 따로 ----------
// th: 카드 색 (a·b·e 금속 테두리, ink 글자, foil 반짝임, bg 앞면 배경)
const SPT = {
  league: { en: 'CHAMPIONS', ko: '리그 우승', a: '#0d3b24', b: '#3fae73', e: '#04140c', ink: '#f6e7b4', foil: .9, dark: 1, bg: 'repeating-conic-gradient(from 0deg at 50% 16%,rgba(255,214,120,.12) 0 5deg,transparent 5deg 15deg),radial-gradient(120% 70% at 50% 0,#3fae73 0,#0f4a2c 46%,#04140c 100%)' },
  cup: { en: 'CUP WINNERS', ko: '컵 우승', a: '#5a0614', b: '#e0233f', e: '#2a0209', ink: '#fff3ee', foil: .7, dark: 1, bg: 'repeating-linear-gradient(125deg,rgba(255,255,255,.09) 0 9px,transparent 9px 26px),linear-gradient(160deg,#e0233f,#6a0718 58%,#2a0209)' },
  lcup: { en: 'LEAGUE CUP', ko: '리그컵 우승', a: '#053a3a', b: '#18a7a0', e: '#021818', ink: '#eafffd', foil: .7, dark: 1, bg: 'repeating-linear-gradient(55deg,rgba(255,255,255,.08) 0 8px,transparent 8px 24px),linear-gradient(160deg,#22c3b8,#0a5a5a 55%,#021818)' },
  cont: { en: 'CONTINENTAL NIGHTS', ko: '대륙 대회 우승', a: '#0a1a4a', b: '#3d6fe0', e: '#030a20', ink: '#eaf2ff', foil: 1, dark: 1, bg: 'radial-gradient(1.4px 1.4px at 18% 22%,#fff,transparent),radial-gradient(1px 1px at 72% 14%,#fff,transparent),radial-gradient(1.2px 1.2px at 84% 40%,#cfe0ff,transparent),radial-gradient(1px 1px at 30% 48%,#fff,transparent),radial-gradient(1.3px 1.3px at 58% 30%,#e8f0ff,transparent),radial-gradient(60% 40% at 50% 36%,rgba(110,170,255,.45),transparent 70%),linear-gradient(172deg,#2550c8,#0a1a4a 55%,#030a20)' },
  nt: { en: 'NATIONAL HERO', ko: '국가대표 우승', a: '#3a0812', b: '#a0182c', e: '#1c040a', ink: '#ffe6ad', foil: .9, dark: 1, bg: 'linear-gradient(118deg,transparent 54%,rgba(255,206,110,.32) 54% 58%,transparent 58%),linear-gradient(165deg,#b01e34,#3a0812 62%,#1c040a)' },
  boot: { en: 'GOLDEN BOOT', ko: '득점왕', a: '#14100a', b: '#6b5428', e: '#070504', ink: '#f4d68a', foil: 1, dark: 1, bg: 'repeating-linear-gradient(115deg,rgba(240,200,110,.13) 0 2px,transparent 2px 13px),radial-gradient(80% 50% at 50% 30%,rgba(240,200,110,.28),transparent 70%),linear-gradient(160deg,#2c2414,#0b0905 62%)' },
  assist: { en: 'PLAYMAKER', ko: '도움왕', a: '#2d5f86', b: '#e2f4ff', e: '#16354d', ink: '#0b2236', foil: .6, bg: 'repeating-linear-gradient(90deg,rgba(255,255,255,.18) 0 1px,transparent 1px 18px),linear-gradient(160deg,#eaf7ff,#8cc2e6 55%,#2d5f86)' },
  mvp: { en: 'PLAYER OF THE YEAR', ko: '올해의 선수', a: '#22074a', b: '#ff57dc', e: '#12032a', ink: '#ffffff', foil: 1, dark: 1, bg: 'radial-gradient(70% 45% at 70% 20%,rgba(255,120,230,.55),transparent 70%),linear-gradient(155deg,#ff57dc,#7a1fd1 46%,#22074a)' },
  pfa: { en: "PLAYERS' PLAYER", ko: '선수협회 올해의 선수', a: '#20104a', b: '#8f6bff', e: '#0e0624', ink: '#ffffff', foil: .9, dark: 1, bg: 'repeating-linear-gradient(140deg,rgba(255,255,255,.07) 0 3px,transparent 3px 16px),linear-gradient(155deg,#a58bff,#4a2bb8 48%,#160a3a)' },
  young: { en: 'YOUNG STAR', ko: '영플레이어', a: '#04202e', b: '#22f0c8', e: '#021018', ink: '#eafffb', foil: .9, dark: 1, bg: 'linear-gradient(180deg,transparent 58%,rgba(34,240,200,.22) 58% 59%,transparent 59%),radial-gradient(60% 40% at 50% 30%,rgba(34,240,200,.4),transparent 70%),linear-gradient(160deg,#18c9a8,#0b5f70 46%,#04202e)' },
  tots: { en: 'TEAM OF THE SEASON', ko: '올해의 팀', a: '#081a55', b: '#4aa3ff', e: '#040d2c', ink: '#ffffff', foil: 1, dark: 1, bg: 'repeating-linear-gradient(100deg,rgba(255,255,255,.11) 0 1px,transparent 1px 21px),radial-gradient(70% 45% at 50% 24%,rgba(140,200,255,.5),transparent 70%),linear-gradient(160deg,#4aa3ff,#1446c8 46%,#081a55)' },
  potm: { en: 'PLAYER OF THE MONTH', ko: '이달의 선수', a: '#1b0a4a', b: '#9b6bff', e: '#0c0526', ink: '#ffffff', foil: .8, dark: 1, bg: 'repeating-radial-gradient(circle at 50% 30%,rgba(255,255,255,.06) 0 2px,transparent 2px 14px),linear-gradient(160deg,#9b6bff,#4b23b8 50%,#1b0a4a)' },
  gotm: { en: 'GOAL OF THE MONTH', ko: '이달의 골', a: '#5a1500', b: '#ffb347', e: '#2a0a00', ink: '#fff6ea', foil: .8, dark: 1, bg: 'conic-gradient(from 210deg at 70% 28%,rgba(255,255,255,.18),transparent 25%,rgba(255,255,255,.1) 40%,transparent 60%),linear-gradient(160deg,#ffb347,#f0601f 46%,#5a1500)' },
  fanv: { en: "FANS' CHOICE", ko: '팬 선정 올해의 선수', a: '#4a0420', b: '#ff7aa8', e: '#240210', ink: '#ffffff', foil: .8, dark: 1, bg: 'radial-gradient(50% 30% at 30% 20%,rgba(255,255,255,.22),transparent 70%),linear-gradient(160deg,#ff7aa8,#d81b60 50%,#4a0420)' },
  ballon: { en: 'GOLDEN BALL', ko: '발롱도르', a: '#c9a85a', b: '#fffaf0', e: '#8a6a24', ink: '#3a2a06', foil: 1, bg: 'radial-gradient(55% 35% at 50% 28%,rgba(255,226,140,.65),transparent 72%),repeating-conic-gradient(from 0deg at 50% 28%,rgba(201,168,90,.16) 0 4deg,transparent 4deg 12deg),linear-gradient(160deg,#fffaf0,#f1e3bf 52%,#c9a85a)' }
};
const SPALIAS = { pfaY: 'young', other: 'potm' };
const spTheme = k => SPT[SPALIAS[k] || k] || SPT.potm;
const SPCLS = k => 'sp-' + (SPT[SPALIAS[k] || k] ? (SPALIAS[k] || k) : 'potm');
// 지난 시즌(기록) + 이번 시즌(진행 중) 우승·수상
function specials(s) {
  const out = [];
  const push = (x, r) => out.push(Object.assign({ club: r.club, sy: r.y }, x));
  for (const r of s.hist || []) {
    for (const t of r.trophies || []) push({ k: t.k, t: trTxt(t), y: t.y || r.label || r.y }, r);
    for (const a of r.awards || []) push({ k: a.k, t: trTxt(a), v: a.v, y: a.y || r.label || r.y }, r);
    if (r.ballon && r.ballon <= 10) push({ k: 'ballon', t: r.ballon === 1 ? '발롱도르 수상' : `발롱도르 ${r.ballon}위`, y: r.label || r.y, top: r.ballon }, r);
  }
  const ss = s.ss; if (ss && s.car) { const r = { club: ss.club || s.car.club, y: s.w.year, label: ss.label }; for (const t of ss.trophies || []) push({ k: t.k, t: trTxt(t), y: ss.label || s.w.year, cur: 1 }, r); for (const a of (ss.mAw || []).concat(ss.awards || [])) push({ k: a.k, t: trTxt(a), v: a.v, y: ss.label || s.w.year, cur: 1 }, r); }
  const seen = new Set(); return out.filter(x => { const k = spKey(x); if (seen.has(k)) return false; seen.add(k); return true; });
}
const spKey = x => `${x.k}|${x.sy}|${x.t}`;
const spStore = (s, key) => { const W = s.wc; const M = W.spc = W.spc || {}; return M[key] = M[key] || { key, clubName: '' }; };
U.spData = function (s, i) {
  const L = specials(s); if (!L.length) return null; i = i == null || i < 0 ? L.length - 1 : Math.min(i, L.length - 1); const x = L[i], key = spKey(x), st = spStore(s, key), th = spTheme(x.k);
  const r = (s.hist || []).find(z => z.y === x.sy && z.club === x.club) || (s.hist || []).find(z => z.y === x.sy) || null, cur = !r;
  const ovr = cur ? C.ovrOf(s.p) : (r.ovr1 || r.ovr0 || C.ovrOf(s.p)), cl = s.w.clubs[x.club] || {};
  const six = six0(s.p).map(([k, v]) => [k, Math.round(v - (C.ovrOf(s.p) - ovr))]);
  const stt = stintStats(s, { d: 0, y: x.sy, club: x.club }, { d: 1e9, y: x.sy });
  const photo = st.img || (cur ? (s.p.photoSrc || s.p.photo) : photoAt(s, r.age, x.club));
  const D = { i, n: L.length, now: cur, card: st, label: seasonL(x.sy), age: cur ? s.p.age : r.age, ovr, ovr0: ovr, pos: cur ? s.p.pos : (r.pos || s.p.pos), club: x.club, clubName: cl.name || '', c1: cl.c1, c2: cl.c2,
    six, t: stt.t, tro: [], aw: [], ballon: 0, best: 0, type: 'special', photo, sp: { k: x.k, t: x.t, v: x.v || '', en: th.en, ko: th.ko, cls: SPCLS(x.k), th }, key };
  D.cut = !!(st.img && (st.imgCut || st.imgA)) || isAlphaUrl(photo); st.clubName = `${th.ko}`;
  return D;
};
U.spList = s => specials(s);
// 작은 카드 (컬렉션 격자): OVR 바로 아래 포지션, 사진, 이름, 능력치 한 줄, 시즌·등급
function mini(s, D, onclick) {
  const t = D.sp ? null : tierOf(D.ovr, D.best), T = D.sp ? D.sp.th : TIERS[t], c = s.w.clubs[D.club];
  return h('button', { class: 'pccard' + (D.sp ? ' sp ' + D.sp.cls : ' t-' + t) + (T.dark ? ' dark' : ''), style: Object.assign({ '--pa': T.a, '--pb': T.b, '--pi': T.ink }, D.sp ? { '--spbg': T.bg } : {}), title: D.sp ? `${D.sp.t} · ${D.label}` : `${D.clubName} · ${D.label} ${typeL(D.type)} · ${T.l}`, onclick },
    D.sp ? h('span', { class: 'rib' }, D.sp.en) : null,
    h('b', null, String(D.ovr)), h('span', { class: 'pos' }, D.pos), c && U.crest ? h('span', { class: 'cr' }, U.crest(c, 18)) : null,
    D.photo ? h('img', { src: D.photo, alt: '', class: D.cut ? 'cut' : '' }) : h('i', null, String(s.p.name || '?').slice(0, 1)),
    h('em', null, nm(s).slice(0, 16)),
    h('div', { class: 'msx' }, ...D.six.map(([k, v]) => h('span', null, h('small', null, k), String(Math.round(v))))),
    h('u', null, `${D.sp ? D.sp.ko : T.l} · ${D.label}`));
}
// ---------- 카드팩 뜯기: 포장지 위쪽을 옆으로 밀거나 누르면 찢어지고, 빛 → 국기 → 포지션 → 엠블럼 → 카드 ----------
function packOpen(holder, s, D, st, done) {
  const T = D.sp ? D.sp.th : TIERS[tierOf(D.ovr, D.best)], big = D.sp || ['gold', 'rare', 'elite', 'best'].includes(tierOf(D.ovr, D.best)), cl = s.w.clubs[D.club];
  const pk = h('div', { class: 'pkx' + (T.dark ? ' dark' : ''), style: { '--pa': T.a, '--pb': T.b, '--pe': T.e, '--pi': T.dark ? '#fff' : T.ink } },
    h('div', { class: 'pkt' }, h('i', { class: 'pkcut' })),
    h('div', { class: 'pkb' }, h('div', { class: 'pkpat' }), h('div', { class: 'pklogo' }, h('b', null, 'RTL')), h('div', { class: 'pkn' }, 'ROAD TO LEGEND'), h('div', { class: 'pks' }, D.sp ? `${D.sp.ko} · ${D.label}` : `${D.clubName} ${typeL(D.type)} · ${D.label}`), h('div', { class: 'pkh' }, '위쪽을 옆으로 밀어 뜯기 · 또는 누르기')),
    h('div', { class: 'pkf' }));
  holder.classList.add('pack'); holder.append(pk);
  let x0 = null, torn = false;
  const skip = h('button', { class: 'btn sm ghost pkskip', onclick: () => finish() }, '건너뛰기');
  const finish = () => { pk.remove(); rv && rv.remove(); skip.remove(); holder.classList.remove('pack', 'revealing'); holder.classList.add('burst'); st._spin(); setTimeout(() => holder.classList.remove('burst'), 1200); done && done(); };
  let rv = null;
  const tear = () => { if (torn) return; torn = true; pk.classList.add('torn'); holder.append(skip);
    setTimeout(() => { pk.classList.add('drop');
      rv = h('div', { class: 'pkrv', style: { '--pa': T.a, '--pb': T.b } }, h('div', { class: 'pkbeams' }), h('div', { class: 'pkstep' }));
      holder.classList.add('revealing'); holder.append(rv);
      const step = rv.querySelector('.pkstep'), seq = big ? [() => U.flag ? U.flag(s.p.nat, 96) : null, () => h('b', { class: 'pkpos' }, D.pos), () => cl && U.crest ? h('div', { class: 'pkcr' }, U.crest(cl, 96)) : null] : [];
      let k = 0; const nx = () => { if (!rv.isConnected) return; if (k >= seq.length) return setTimeout(finish, big ? 200 : 500); const el = seq[k++](); step.replaceChildren(el ? h('div', { class: 'pkin' }, el) : ''); setTimeout(nx, 780); };
      setTimeout(nx, big ? 650 : 250); }, 380); };
  pk.addEventListener('pointerdown', e => { x0 = e.clientX; });
  pk.addEventListener('pointermove', e => { if (x0 != null && Math.abs(e.clientX - x0) > 50) { x0 = null; tear(); } });
  pk.addEventListener('pointerup', () => { if (x0 != null) tear(); x0 = null; });
}
// ---------- PNG로 내보내기: 카드 한 면을 평면으로 다시 그려 SVG(foreignObject)로 옮긴 뒤 캔버스에서 PNG로 ----------
let fontData = null;
async function fontCss() { if (fontData !== null) return fontData; try { const b = await (await fetch('fonts/anton.woff')).blob(); fontData = await new Promise(r => { const fr = new FileReader(); fr.onload = () => r(`@font-face{font-family:'RTLCard';src:url(${fr.result}) format('woff');}`); fr.onerror = () => r(''); fr.readAsDataURL(b); }); } catch (e) { fontData = ''; } return fontData; }
const PSEUDO = ['::before', '::after'];
function inline(src, dst) {
  const cs = getComputedStyle(src); let t = ''; for (let i = 0; i < cs.length; i++) { const k = cs[i]; t += `${k}:${cs.getPropertyValue(k)};`; } dst.setAttribute('style', t);
  const a = [...src.children], b = [...dst.children]; for (let i = 0; i < a.length; i++) if (b[i]) inline(a[i], b[i]);
  for (const ps of PSEUDO) { const pc = getComputedStyle(src, ps), ct = pc.getPropertyValue('content'); if (!ct || ct === 'none' || ct === 'normal') continue; const el = document.createElement('span'); let u = ''; for (let i = 0; i < pc.length; i++) { const k = pc[i]; u += `${k}:${pc.getPropertyValue(k)};`; } el.setAttribute('style', u); el.textContent = ct.replace(/^["']|["']$/g, ''); if (ps === '::before') dst.insertBefore(el, dst.firstChild); else dst.appendChild(el); }
}
U.cardPng = async function (s, D, side) {
  const T = D.sp ? D.sp.th : TIERS[tierOf(D.ovr, D.best)], tk = tierOf(D.ovr, D.best);
  const face = side === 'back' ? back(s, D, T) : front(s, D, T);
  face.style.transform = 'none'; face.style.backfaceVisibility = 'visible';
  const box = h('div', { class: 'pc3 pcexport' + (T.dark ? ' dark' : '') + (D.sp ? ' sp ' + D.sp.cls : ' t-' + tk), style: Object.assign({ position: 'fixed', left: '-2000px', top: '0', width: '280px', height: '404px', transform: 'none', '--pa': T.a, '--pb': T.b, '--pe': T.e, '--pi': T.ink, '--foil': T.foil, '--cc': D.c1 || '#3987e5', '--fx': '30%', '--fy': '20%', '--gl': '.45', '--sh': '0px' }, D.sp ? { '--spbg': T.bg } : {}) }, face);
  document.body.append(box);
  await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
  const clone = box.cloneNode(true); inline(box, clone); box.remove();
  clone.style.position = 'static'; clone.style.left = '0'; clone.style.transform = 'none';
  const css = await fontCss(), K = 3, W = 280, H = 404;
  const xml = new XMLSerializer().serializeToString(clone);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * K}" height="${H * K}" viewBox="0 0 ${W} ${H}"><style>${css}</style><foreignObject x="0" y="0" width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px">${xml}</div></foreignObject></svg>`;
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  const cv = document.createElement('canvas'); cv.width = W * K; cv.height = H * K; const x = cv.getContext('2d'); x.drawImage(im, 0, 0, W * K, H * K);
  return cv.toDataURL('image/png');
};
const dl = (url, name) => { const a = document.createElement('a'); a.href = url; a.download = name; document.body.append(a); a.click(); setTimeout(() => a.remove(), 100); };
// ---------- 보기 창: ‹ › 로 넘기기, 뒤집기·돌리기·사진 편집·PNG. opt.sp = 특별 카드 목록 / opt.reveal = 카드팩 뜯기부터 ----------
U.cardView = function (i, opt) {
  const s = S(); if (!s || !s.p) return; opt = opt || {};
  const sp = !!opt.sp, L = sp ? specials(s) : C.cards(s); if (!L.length) return toast(sp ? '아직 특별 카드가 없습니다.' : '아직 발급된 카드가 없습니다.');
  if (typeof i === 'string') i = sp ? L.findIndex(x => spKey(x) === i) : L.findIndex(x => x.id === i);
  let k = i == null || i < 0 || i >= L.length ? L.length - 1 : i;
  const get = j => sp ? U.spData(s, j) : U.cardData(s, j);
  U.overlay(close => {
    const holder = h('div', { class: 'pcwrap' }), cap = h('div', { class: 'pccap mute' }), cnt = h('span', { class: 'pcn mute' });
    const draw = reveal => { const D = get(k); if (!D) return; const st = U.card3d(s, D, { ry: reveal ? 180 : 0 }); holder.querySelectorAll('.pkx,.pkrv,.pkskip').forEach(x => x.remove()); holder.replaceChildren(st);
      const T = D.sp ? D.sp.th : TIERS[tierOf(D.ovr, D.best)]; cap.textContent = D.sp ? `${D.sp.t} · ${D.clubName} · ${D.label}` : `${D.clubName} · ${D.label} ${typeL(D.type)} · ${T.l}`; cnt.textContent = `${k + 1} / ${L.length}`;
      if (reveal) packOpen(holder, s, D, st); };
    const nav = h('div', { class: 'pcnav' }, h('button', { class: 'shnavb', 'aria-label': '이전 카드', onclick: () => { k = (k - 1 + L.length) % L.length; draw(); } }, '‹'), cnt, h('button', { class: 'shnavb', 'aria-label': '다음 카드', onclick: () => { k = (k + 1) % L.length; draw(); } }, '›'));
    setTimeout(() => draw(!!opt.reveal), 0);
    const st = () => holder.querySelector('.pcstage');
    const png = async side => { const D = get(k); if (!D) return; try { const u = await U.cardPng(s, D, side); dl(u, `${String(s.p.name || 'player').replace(/\s+/g, '_')}_${D.sp ? D.sp.en.replace(/[^A-Z]+/g, '') : D.clubName.replace(/\s+/g, '')}_${D.label.replace('/', '-')}${side === 'back' ? '_back' : ''}.png`); toast('PNG로 저장했습니다.'); } catch (e) { console.error(e); toast('이 브라우저에서는 카드를 이미지로 만들 수 없습니다.'); } };
    const editPhoto = () => { if (sp) { const D = get(k); U.cardPhoto(D.card, () => draw()); } else U.cardPhoto(k, () => draw()); };
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, sp ? '특별 카드' : '선수 카드'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, s.p.name)),
      h('div', { class: 'body pcbody' }, holder, cap, nav, h('div', { class: 'pcbtns' },
        h('button', { class: 'btn sm', onclick: () => st() && st()._flip() }, '뒤집기'),
        h('button', { class: 'btn sm ghost', onclick: () => st() && st()._spin() }, '돌리기'),
        h('button', { class: 'btn sm ghost', onclick: editPhoto }, '사진 편집'),
        h('button', { class: 'btn sm ghost', onclick: () => png('front') }, 'PNG (앞면)'),
        h('button', { class: 'btn sm ghost', onclick: () => png('back') }, 'PNG (뒷면)'),
        h('button', { class: 'btn sm ghost', onclick: () => draw(true) }, '카드팩 다시 뜯기')),
        h('div', { class: 'mute pchint' }, '끌어서 돌리기 · 두 번 누르면 뒤집기 · 마우스를 올리면 기울어집니다'))];
  }, { cls: 'pcbox', clickClose: true });
};
U.cardSec = () => null; // v73: 카드는 '카드 컬렉션' 탭에서만
// ---------- 카드 컬렉션 탭: 도감·구단 세트·선수 카드·특별 카드·사진 기록·앨범 ----------
const TORD = ['bronze', 'silver', 'gold', 'rare', 'elite', 'best'];
U.pages = U.pages || {};
U.pages.cards = function () {
  const s = S(); const root = h('div', { class: 'wrap screen pccolpg' });
  if (!s || !s.wc) { root.append(h('div', { class: 'empty' }, '월드 커리어에서 볼 수 있습니다.')); return root; }
  const L = C.cards(s), v = U.st.pccol = U.st.pccol || { sort: 'new', club: '' };
  const D = L.map((_, i) => U.cardData(s, i)).filter(Boolean).map(d => Object.assign(d, { tier: tierOf(d.ovr, d.best) }));
  const SPL = specials(s), SPD = SPL.map((_, i) => U.spData(s, i)).filter(Boolean);
  const cnt = {}; for (const d of D) cnt[d.tier] = (cnt[d.tier] || 0) + 1;
  const best = D.slice().sort((a, b) => b.ovr - a.ovr)[0];
  const sub = t => h('small', { class: 'mute', style: { fontWeight: 400, marginLeft: '8px', fontSize: '12px' } }, t);
  root.append(h('div', { class: 'ehead', style: { margin: '18px 0 12px' } }, h('h1', null, '카드 컬렉션'), h('div', { class: 'mute' }, `${s.p.name} · 선수 카드 ${D.length}장 · 특별 카드 ${SPD.length}장`)));
  const dex = h('div', { class: 'pcdex' }, ...TORD.map(t => { const T = TIERS[t], n = cnt[t] || 0; return h('div', { class: 'pcdexi' + (n ? '' : ' off') + (T.dark ? ' dark' : ''), style: { '--pa': T.a, '--pb': T.b, '--pi': T.ink }, title: n ? `${T.l} ${n}장` : `${T.l} — 아직 없음` }, h('i'), h('b', null, n ? String(n) : '?'), h('small', null, T.l)); }));
  root.append(h('div', { class: 'sec' }, h('h3', null, '티어 도감', sub('OVR 65 실버 · 75 골드 · 82 레어 골드 · 87 엘리트 · 활약이 뚜렷한 시즌은 레전드 시즌')),
    h('div', { class: 'in pcsum' }, dex, best ? h('div', { class: 'pcbest' }, h('span', { class: 'mute' }, '최고 카드'), h('b', null, `${best.ovr} ${best.pos}`), h('span', null, `${best.clubName} · ${best.label}`), h('button', { class: 'btn sm ghost', onclick: () => U.cardView(best.i) }, '보기')) : null)));
  const sets = new Map(); for (const d of D) { const k = d.club; const x = sets.get(k) || { club: k, n: 0, y0: d.card.y, y1: d.card.y, top: 0, name: d.clubName }; x.n++; x.y0 = Math.min(x.y0, d.card.y); x.y1 = Math.max(x.y1, d.card.y); x.top = Math.max(x.top, d.ovr); sets.set(k, x); }
  if (sets.size) root.append(h('div', { class: 'sec' }, h('h3', null, '구단 세트'), h('div', { class: 'in pcsets' }, ...[...sets.values()].map(x => { const c = s.w.clubs[x.club]; return h('button', { class: 'pcset' + (v.club === x.club ? ' on' : ''), onclick: () => { v.club = v.club === x.club ? '' : x.club; U.stay(); } }, c && U.crest ? U.crest(c, 28) : null, h('div', null, h('b', null, x.name), h('small', { class: 'mute' }, `${x.n}장 · ${x.y0 === x.y1 ? seasonL(x.y0) : seasonL(x.y0) + '–' + seasonL(x.y1)} · 최고 ${x.top}`))); }))));
  const ORD = { new: (a, b) => b.i - a.i, old: (a, b) => a.i - b.i, ovr: (a, b) => b.ovr - a.ovr || b.i - a.i, tier: (a, b) => TORD.indexOf(b.tier) - TORD.indexOf(a.tier) || b.ovr - a.ovr };
  const list = D.filter(d => !v.club || d.club === v.club).sort(ORD[v.sort] || ORD.new);
  const segB = h('div', { class: 'seg' }, ...[['new', '최신순'], ['old', '오래된 순'], ['ovr', 'OVR순'], ['tier', '티어순']].map(([k, l]) => h('button', { class: v.sort === k ? 'on' : '', onclick: () => { v.sort = k; U.stay(); } }, l)));
  root.append(h('div', { class: 'sec' }, h('h3', null, '선수 카드', sub(v.club ? `${(s.w.clubs[v.club] || {}).name || ''} · ${list.length}장` : `${list.length}장 · 입단·이적·임대·새 시즌마다 발급`)),
    h('div', { class: 'in' }, h('div', { class: 'pccolbar' }, segB, v.club ? h('button', { class: 'btn sm ghost', onclick: () => { v.club = ''; U.stay(); } }, '전체 보기') : null),
      list.length ? h('div', { class: 'pcgrid' }, ...list.map(d => mini(s, d, () => U.cardView(d.i)))) : h('div', { class: 'empty' }, '카드가 없습니다.'))));
  root.append(h('div', { class: 'sec' }, h('h3', null, '특별 카드', sub('우승·수상할 때마다 한 장 · 종류마다 디자인이 다릅니다 · 눌러서 보고 사진을 따로 넣을 수 있습니다')),
    h('div', { class: 'in' }, SPD.length ? h('div', { class: 'pcgrid' }, ...SPD.slice().reverse().map(d => mini(s, d, () => U.cardView(d.i, { sp: 1 }))))
      : h('div', { class: 'empty' }, '아직 특별 카드가 없습니다. 우승하거나 시즌·이달의 상을 받으면 생깁니다.'))));
  if (U.photoHistSec) { const ph = U.photoHistSec(s); if (ph) root.append(ph); }
  if (U.albumSec) root.append(U.albumSec(s));
  return root;
};
})(window);
