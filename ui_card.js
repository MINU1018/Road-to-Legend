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
  if (!c.img && U.cardAutoCut) try { U.cardAutoCut(S, c); } catch (e) { console.error(e); } // v81.1: 새 카드는 배경 지우기(최소 단계)를 켠 채로
  return c;
};
// v81.1: 카드 사진 자동 — 프로필 사진에서 배경을 가장 약한 단계(허용치 12)로 지워 카드 사진 칸에 맞춰 넣는다. 사진 편집에서 언제든 바꿀 수 있다
U.cardAutoCut = function (S, card, src0) {
  if (typeof document === 'undefined' || !S || !S.p || card.imgCut === 0) return; const src = src0 || S.p.photoSrc || S.p.photo; if (!src) return; // v82: 직접 끈 카드(imgCut 0)는 건드리지 않는다
  const W = 178, H = 196, K = 3, im = new Image(); im.crossOrigin = 'anonymous';
  im.onload = () => { try { const I = cutBg(im, 12, { holes: false, seeds: [] }); const out = document.createElement('canvas'); out.width = W * K; out.height = H * K; const x = out.getContext('2d');
      const iw = I.naturalWidth || I.width, ih = I.naturalHeight || I.height, base = Math.max(W / iw, H / ih), w = iw * base, hh = ih * base; x.imageSmoothingQuality = 'high'; x.drawImage(I, (W - w) / 2 * K, (H - hh) / 2 * K, w * K, hh * K);
      let url = out.toDataURL('image/webp', .92); if (!/^data:image\/webp/.test(url)) url = out.toDataURL('image/png');
      if (card.img) return; Object.assign(card, { img: url, imgSrc: srcRef(S, src), imgZ: 1, imgX: 0, imgY: 0, imgB: 100, imgG: 0, imgCut: 1, imgA: 1, imgT: 12, imgH: 0 }); U.save && U.save(); } catch (e) { console.error(e); } };
  im.src = src; };
// 그 카드 기간(입단 ~ 다음 카드)의 그 구단 기록
function stintStats(s, card, next) {
  // v79: 다음 카드가 다음 시즌에 시작하면 그 시즌은 이 카드에 넣지 않는다 (예전: 다음 시즌 발롱도르·수상이 앞 시즌 카드 뒷면에도 붙고, 앞 시즌까지 레전드 시즌이 됐다)
  const t = { apps: 0, goals: 0, assists: 0, min: 0, rs: 0, rn: 0, motm: 0 }, d0 = card.d || 0, d1 = next ? next.d : 1e9, y0 = card.y, y1 = next ? (next.y > y0 ? next.y - 1 : next.y) : 1e9;
  const add = (x, cl) => { if (!x.p || x.c === 'nt' || x.c === 'ntY' || x.c === 'youth' || cl !== card.club) return; if (x.d != null && (x.d < d0 || x.d >= d1)) return; t.apps++; t.goals += x.g || 0; t.assists += x.a || 0; t.min += x.mi || 0; if (x.r) { t.rs += x.r; t.rn++; } if (x.mo) t.motm++; };
  for (const r of s.hist) { if (!r.log || r.y < y0 || r.y > y1) continue; for (const x of r.log) add(x, x.cl || r.club); }
  if (s.ss && !next) for (const m of s.ss.matches) add({ p: m.played, c: m.comp, d: m.d, g: m.played ? m.st.goals : 0, a: m.played ? m.st.assists : 0, mi: m.played ? (m.st.min || m.min || 0) : 0, r: m.rating, mo: m.motm }, m.club || s.ss.club);
  const tro = [], aw = []; let ballon = 0;
  for (const r of s.hist) { if (r.y < y0 || r.y > y1 || r.club !== card.club) continue; tro.push(...(r.trophies || [])); aw.push(...(r.awards || [])); if (r.ballon && (!ballon || r.ballon < ballon)) ballon = r.ballon; }
  t.rating = t.rn ? t.rs / t.rn : 0; return { t, tro, aw, ballon };
}
// v74: 그 시즌 국가대표 기록
function ntStats(s, y) { const t = { apps: 0, goals: 0, assists: 0, min: 0, rs: 0, rn: 0, motm: 0 }; for (const x of allLogs(s)) { if (x.sy !== y || x.c !== 'nt' || !x.p) continue; t.apps++; t.goals += x.g || 0; t.assists += x.a || 0; t.min += x.mi || 0; if (x.r) { t.rs += x.r; t.rn++; } if (x.mo) t.motm++; } t.rating = t.rn ? t.rs / t.rn : 0; return { t, tro: [], aw: [], ballon: 0 }; }
function photoAt(s, age, club) { const H = (s.p.photoHist || []).filter(e => e.th || e.full || e.md); if (!H.length || age == null) return s.p.photo || null; const pick = L => L.filter(e => e.age <= age).sort((a, b) => a.age - b.age).pop(); const c = (club && pick(H.filter(e => e.club === club))) || pick(H); return c ? (c.md || c.full || c.th) : (s.p.photo || H[0].th); } // v60: 그 카드의 구단·나이에 맞는 사진
U.cardData = function (s, i) {
  const L = C.cards(s); if (!L.length) return null; i = i == null || i < 0 ? L.length - 1 : i; const card = L[i]; if (!card) return null;
  const now = i === L.length - 1 && card.club === s.car.club, next = L[i + 1], st = stintStats(s, card, next), cl = s.w.clubs[card.club] || {};
  const ovr = now ? C.ovrOf(s.p) : card.ovr1 != null ? card.ovr1 : card.ovr, six = now ? six0(s.p) : card.six1 || card.six || six0(s.p).map(([k, v]) => [k, Math.round(v - (C.ovrOf(s.p) - ovr))]);
  // v59: 레전드 시즌은 내 활약이 뚜렷할 때만 — 발롱도르 3위 안, 올해의 팀·MVP·득점왕, 또는 리그·대륙 우승 + 그 구단에서 20경기 이상·평점 7.0 이상
  const auto = (st.ballon && st.ballon <= 3) || st.aw.some(x => ['tots', 'mvp', 'boot'].includes(x.k)) || (st.tro.some(x => ['league', 'cont'].includes(x.k)) && st.t.apps >= 20 && st.t.rating >= 7.25) ? 1 : 0;
  const best = card.lg === 1 || card.lg === 0 ? card.lg : auto; // v79: 직접 고른 값이 있으면 그것 (card.lg: 1 레전드 · 0 일반 · 없음 자동)
  // v73: 날짜(년.월) 대신 시즌으로
  const D = { i, n: L.length, now, card, label: seasonL(card.y), age: now ? s.p.age : card.age1 || card.age, ovr, ovr0: card.ovr, pos: now ? s.p.pos : card.pos, club: card.club, clubName: cl.name || card.clubName, c1: cl.c1, c2: cl.c2, lgName: (s.w.lg[cl.lg] || {}).name || '',
    six, t: st.t, tro: st.tro, aw: st.aw, ballon: st.ballon, best, auto, type: card.type, fee: card.fee, photo: card.img || (now ? (s.p.photoSrc || s.p.photo) : photoAt(s, card.age1 || card.age, card.club)), value: now ? s.value : null };
  D.cut = !!(card.img && (card.imgCut || card.imgA)) || isAlphaUrl(D.photo); return D;
};
const nm = s => String(s.p.name || '').toUpperCase();
const seasonL = y => C.wLabel ? C.wLabel(y) : `${y}/${String((y + 1) % 100).padStart(2, '0')}`;
const isAlphaUrl = u => typeof u === 'string' && /^data:image\/(png|webp)/.test(u); // v73: 투명 배경 사진은 가장자리를 흐리지 않는다 (네모 테두리 방지)
const trTxt = x => typeof x === 'string' ? x : (x.t || x.n || x.name || '');
// v79: 카드 모양·효과·장식을 종류마다 다르게 — 모양(외곽) 7가지 × 움직이는 효과 7가지 × 테두리 장식 4가지
//  모양은 % 꼭짓점 하나로 정의해 CSS clip-path(앞·뒷면·두께·작은 카드)와 테두리 SVG에 함께 쓴다
const SHP = {
  shield: [[14, 0], [86, 0], [100, 7], [100, 88], [50, 100], [0, 88], [0, 7]],
  fut: [[0, 8.5], [2.34, 8.34], [4.59, 7.85], [6.67, 7.07], [8.49, 6.01], [9.98, 4.72], [11.09, 3.25], [11.77, 1.66], [12, 0], [88, 0], [88.23, 1.66], [88.91, 3.25], [90.02, 4.72], [91.51, 6.01], [93.33, 7.07], [95.41, 7.85], [97.66, 8.34], [100, 8.5], [100, 85], [99.4, 88.2], [97.8, 90.4], [95.4, 91.8], [50, 100], [4.6, 91.8], [2.2, 90.4], [0.6, 88.2], [0, 85]], // v79.1: 모든 카드 같은 모양 — 위 두 모서리가 안으로 파이고 아래가 완만하게 모이는 카드
  crown: [[0, 6], [16, 6], [24, 0], [32, 6], [42, 6], [50, 0], [58, 6], [68, 6], [76, 0], [84, 6], [100, 6], [100, 90], [86, 100], [14, 100], [0, 90]],
  arch: (() => { const P = [[0, 96], [0, 14]]; for (let i = 1; i < 12; i++) { const a = Math.PI - i / 12 * Math.PI; P.push([+(50 + 50 * Math.cos(a)).toFixed(2), +(14 - 14 * Math.sin(a)).toFixed(2)]); } P.push([100, 14], [100, 96], [96, 100], [4, 100]); return P; })(),
  oct: [[10, 0], [90, 0], [100, 6], [100, 94], [90, 100], [10, 100], [0, 94], [0, 6]],
  banner: [[6, 0], [94, 0], [100, 4], [100, 100], [50, 93], [0, 100], [0, 4]],
  dia: [[50, 0], [100, 8], [100, 87], [50, 100], [0, 87], [0, 8]],
  notch: [[0, 3], [38, 3], [43, 0], [57, 0], [62, 3], [100, 3], [100, 88], [58, 100], [42, 100], [0, 88]]
};
// 종류별 [모양, 효과, 장식] (효과: rays 빛줄기 · spark 반짝임 · holo 홀로그램 · aura 테두리 광 · smoke 연기 · grid 격자·스캔 · streak 속도선)
const SPLOOK = {
  league: ['crown', 'rays', 'gem'], cup: ['crown', 'streak', 'gem'], lcup: ['crown', 'grid', 'double'], cont: ['crown', 'spark', 'gem'], nt: ['crown', 'rays', 'double'],
  ballon: ['arch', 'holo', 'gem'], mvp: ['arch', 'aura', 'corner'], pfa: ['arch', 'holo', 'corner'], fanv: ['arch', 'smoke', 'corner'],
  boot: ['notch', 'rays', 'side'], assist: ['notch', 'grid', 'side'], young: ['notch', 'spark', 'side'], tots: ['notch', 'holo', 'double'], potm: ['notch', 'smoke', 'side'], gotm: ['notch', 'streak', 'side'],
  totw: ['oct', 'grid', 'side'], motm: ['oct', 'aura', 'side'], hat: ['oct', 'streak', 'corner'], debut: ['oct', 'spark', 'corner'],
  cent: ['banner', 'rays', 'corner'], fstar: ['banner', 'spark', 'corner'], eoae: ['banner', 'smoke', 'double'], globe: ['banner', 'grid', 'corner'], shape: ['banner', 'holo', 'double'], rtg: ['banner', 'rays', 'gem'],
  ntc: ['dia', 'aura', 'double'], ntdeb: ['dia', 'spark', 'corner'], ntgoal: ['dia', 'rays', 'gem'], ntcap: ['dia', 'holo', 'gem']
};
const TLOOK = { bronze: ['shield', '', ''], silver: ['shield', '', ''], gold: ['shield', '', ''], rare: ['shield', '', 'corner'], elite: ['shield', 'spark', 'double'], best: ['shield', 'rays', 'gem'] };
// v79.3: 같은 종류라도 시즌마다 효과·장식이 바뀐다 (색은 종류마다 그대로) — 효과 12가지 × 장식 6가지
const FXALL = ['rays', 'spark', 'holo', 'aura', 'smoke', 'grid', 'streak', 'band', 'marble', 'wave', 'nebula', 'confetti'], ORNALL = ['gem', 'corner', 'double', 'side', 'laurel', 'stars'];
const hs = t => { let x = 7; for (const ch of String(t)) x = (x * 31 + ch.charCodeAt(0)) >>> 0; return x; };
const lookOf = D => { if (!D.sp) return TLOOK[D.tier || tierOf(D.ovr, D.best)] || TLOOK.gold;
  const b = SPLOOK[SPALIAS[D.sp.k] || D.sp.k] || ['shield', 'holo', 'corner'], v = hs(D.sp.k + '|' + (D.label || '')) % 3;
  if (!v) return b; const q = hs((D.label || '') + D.sp.k); return [b[0], FXALL[(FXALL.indexOf(b[1]) + 1 + q % 11) % 12], ORNALL[(ORNALL.indexOf(b[2]) + 1 + (q >> 4) % 5) % 6]]; };
const lookCls = D => { const [, b, c] = lookOf(D); return ` shp-fut${b ? ' fx-' + b : ''}${c ? ' orn-' + c : ''}`; }; // v79.1: 모양은 하나로 고정, 종류는 색·테두리·효과·장식으로만
const pts = (sh, ins) => (SHP[sh] || SHP.shield).map(([x, y]) => { let X = x * 2.8, Y = y * 4.04; if (ins) { X = 140 + (X - 140) * (280 - ins * 2) / 280; Y = 202 + (Y - 202) * (404 - ins * 2) / 404; } return X.toFixed(1) + ',' + Y.toFixed(1); }).join(' ');
U.cardClip = sh => 'polygon(' + (SHP[sh] || SHP.shield).map(([x, y]) => x + '% ' + y + '%').join(',') + ')';
// 테두리 장식 (SVG): gem 위쪽 보석 · corner 모서리 꺾쇠 · double 이중 안쪽선 · side 양옆 세로 띠
function ornSvg(orn, sh) {
  const top = (SHP[sh] || SHP.shield).filter(p => p[0] === 50).sort((a, b) => a[1] - b[1])[0], ty = top ? top[1] * 4.04 : 0;
  if (orn === 'gem') { const y = 381; return `<g transform="translate(140 ${y})"><path d="M0-11 9 0 0 11-9 0Z" fill="var(--pb)" stroke="var(--pi)" stroke-opacity=".7" stroke-width="1.2"/><path d="M0-11 0 11M-9 0 9 0" stroke="var(--pi)" stroke-opacity=".35" stroke-width=".7"/><path d="M-60 0H-16M16 0H60" stroke="var(--pi)" stroke-opacity=".45" stroke-width="1"/><circle cx="-64" r="2" fill="var(--pi)" fill-opacity=".55"/><circle cx="64" r="2" fill="var(--pi)" fill-opacity=".55"/></g>`; }
  if (orn === 'double') return `<polygon points="${pts(sh, 17)}" fill="none" stroke="var(--pi)" stroke-opacity=".3" stroke-width="1.1"/><polygon points="${pts(sh, 20)}" fill="none" stroke="var(--pi)" stroke-opacity=".14" stroke-width=".7" stroke-dasharray="2 3"/>`;
  if (orn === 'corner') { const c = (x, y, dx, dy) => `<path d="M${x} ${y + dy * 26}V${y}H${x + dx * 26}" fill="none" stroke="var(--pi)" stroke-opacity=".55" stroke-width="1.6"/><path d="M${x + dx * 5} ${y + dy * 16}V${y + dy * 5}H${x + dx * 16}" fill="none" stroke="var(--pi)" stroke-opacity=".3" stroke-width=".9"/>`; return c(258, 44, -1, 1) + c(22, 342, 1, -1) + c(258, 342, -1, -1); } // v79.8: 왼쪽 위 꺾쇠는 OVR 글자와 겹쳐 뺀다
  if (orn === 'laurel') { const leaf = (x, y, a) => `<ellipse cx="${x}" cy="${y}" rx="6" ry="2.6" transform="rotate(${a} ${x} ${y})" fill="var(--pi)" fill-opacity=".5"/>`; let g = '';
    for (let i = 0; i < 6; i++) { const t = i / 5, xl = 108 - t * 44, yl = 392 - t * 22 - t * t * 8; g += leaf(xl, yl, -150 + t * 50) + leaf(280 - xl, yl, -30 - t * 50); }
    return `<path d="M108 392Q80 384 64 362M172 392Q200 384 216 362" fill="none" stroke="var(--pi)" stroke-opacity=".45" stroke-width="1.2"/>${g}`; }
  if (orn === 'stars') { const st = (x, y, r) => { let d = ''; for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; d += (i ? 'L' : 'M') + (x + rr * Math.cos(a)).toFixed(1) + ' ' + (y + rr * Math.sin(a)).toFixed(1); } return `<path d="${d}Z" fill="var(--pi)" fill-opacity=".6"/>`; };
    return [100, 120, 140, 160, 180].map((x, i) => st(x, 384 - (i === 2 ? 2 : 0), i === 2 ? 6 : 4.2)).join('') + `<path d="M40 372H86M194 372H240" stroke="var(--pi)" stroke-opacity=".35" stroke-width="1"/>`; }
  if (orn === 'side') return `<g stroke="var(--pi)" stroke-opacity=".38" stroke-width="1"><path d="M15 70V300M265 70V300"/></g><g fill="var(--pi)" fill-opacity=".5">${[0, 1, 2, 3].map(i => `<rect x="12" y="${92 + i * 52}" width="6" height="18" rx="2"/><rect x="262" y="${92 + i * 52}" width="6" height="18" rx="2"/>`).join('')}</g>`;
  return '';
}
let gid = 0;
function frame(D) {
  const k = 'pcg' + (++gid), orn = D ? lookOf(D)[2] : '', sh = 'fut';
  const el = document.createElement('div'); el.className = 'pcframe';
  el.innerHTML = `<svg viewBox="0 0 280 404" preserveAspectRatio="none" aria-hidden="true"><defs>
<linearGradient id="${k}a" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".85"/><stop offset=".45" stop-color="#fff" stop-opacity=".12"/><stop offset=".55" stop-color="#000" stop-opacity=".12"/><stop offset="1" stop-color="#000" stop-opacity=".6"/></linearGradient>
<linearGradient id="${k}b" x1="1" y1="1" x2="0" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".45"/></linearGradient></defs>
<polygon points="${pts(sh)}" fill="none" stroke="url(#${k}a)" stroke-width="9"/><polygon points="${pts(sh, 9)}" fill="none" stroke="url(#${k}b)" stroke-width="2.2"/><polygon points="${pts(sh, 12)}" fill="none" stroke="var(--pi)" stroke-opacity=".28" stroke-width=".8"/>${ornSvg(orn, sh)}</svg>`;
  return el;
}
const layers = D => [h('div', { class: 'pcbg' }), h('div', { class: 'pcglow' }), h('div', { class: 'pcfx' }), h('div', { class: 'pcfoil' }), h('div', { class: 'pcglare' }), h('div', { class: 'pcfxt' }), frame(D)];
// v73: 앞면 — OVR·포지션을 붙이고, 능력치는 아래 한 줄(라벨 위·숫자 아래), 바닥은 등급(또는 특별 카드 이름)·시즌
// v79.1: 팀 관련 수상·기록 카드는 오른쪽 위에 걸쳐 희미한 팀 엠블럼
const TEAMK = new Set(['club', 'fanv', 'league', 'cup', 'lcup', 'cont', 'cent', 'eoae']);
const teamWm = (s, D, sz) => { const c = D.sp && TEAMK.has(D.sp.k) ? s.w.clubs[D.club] : null; return c && U.crest ? h('div', { class: 'pccwm', 'aria-hidden': 'true' }, U.crest(c, sz)) : null; };
function front(s, D, T) {
  const cl = s.w.clubs[D.club];
  const LY = layers(D);
  return h('div', { class: 'pcf pcface' }, ...LY.slice(0, 3), teamWm(s, D, 190),
    D.sp ? h('div', { class: 'pcrib', title: D.sp.en }, spCode(D)) : null,
    h('div', { class: 'pcph' + (D.cut ? ' cut' : '') }, D.photo ? h('img', { src: D.photo, alt: '', draggable: 'false' }) : h('div', { class: 'pcsil' }, String(s.p.name || '?').slice(0, 1))),
    h('div', { class: 'pcl' }, h('b', { class: 'pcovr' }, String(D.ovr)), h('span', { class: 'pcpos' }, D.pos), h('i', { class: 'pcsep' }),
      h('span', { class: 'pcflag' }, U.flag ? U.flag(s.p.nat, 38) : null), cl && U.crest ? h('span', { class: 'pccrest' }, U.crest(cl, 42)) : null),
    h('div', { class: 'pcname' }, nm(s)),
    h('div', { class: 'pcsix' }, ...D.six.map(([k, v]) => h('div', null, h('b', null, String(Math.round(v))), h('span', null, k)))), // 크게 볼 때는 3 × 2
    h('div', { class: 'pcfoot' }, h('span', null, D.sp ? D.sp.ko : T.l), D.comp ? h('img', { class: 'pccomp' + (D.comp.dark ? ' dk' : ''), src: D.comp.url, alt: '' }) : h('i'), h('span', null, D.label)),
    ...LY.slice(3));
}
// 뒷면 — 나이를 함께 적고, 입단·떠날 때 OVR 줄은 없앤다 (시즌마다 카드가 나오므로)
function back(s, D, T) {
  const t = D.t || {}, rows = [['경기', t.apps || 0], ['골', t.goals || 0], ['도움', t.assists || 0], ['평균 평점', t.rating ? t.rating.toFixed(2) : '-'], ['출전 시간', `${(t.min || 0).toLocaleString()}분`], ['경기 최우수', t.motm || 0]];
  const tro = (D.tro || []).map(trTxt).filter(Boolean), aw = (D.aw || []).map(trTxt).filter(Boolean);
  const join = D.sp ? `${D.label} · ${D.age}세` : `${D.label} ${typeL(D.type)} · ${D.age}세${D.fee ? ` · 이적료 ${C.fmtEUR(D.fee)}` : ''}`;
  const LY = layers(D);
  return h('div', { class: 'pcb pcface' }, ...LY.slice(0, 2),
    h('div', { class: 'pcbcol' }, // v78: 머리·기록·수상 줄을 위에서부터 차례로 쌓는다 (고정 위치라 글이 길면 겹치던 문제)
    h('div', { class: 'pcbh' }, cl0(s, D), h('b', null, D.sp ? D.sp.t : (D.clubName || '')), h('span', null, D.sp ? `${D.clubName || ''} · ${join}` : join)),
    D.sp && !(t.apps || t.min) ? null : h('div', { class: 'pcbst' }, ...rows.map(([k, v]) => h('div', null, h('span', null, k), h('b', null, String(v))))), // v78: 기록이 없는 특수 카드는 0만 늘어놓지 않는다
    h('div', { class: 'pcbx' }, D.sp && D.sp.list ? h('div', { class: 'pcbl' }, ...D.sp.list.slice(0, 7).map(x => h('div', null, x)), D.sp.list.length > 7 ? h('div', null, `외 ${D.sp.list.length - 7}회`) : null) : D.sp && D.sp.v ? h('div', null, D.sp.v) : null, D.ballon ? h('div', null, `발롱도르 ${D.ballon}위`) : null,
      ...tro.slice(0, 4).map(x => h('div', null, '🏆 ' + x)), tro.length > 4 ? h('div', null, `외 우승 ${tro.length - 4}회`) : null, ...aw.slice(0, 3).map(x => h('div', null, '★ ' + x)), D.value ? h('div', null, `이적 가치 ${C.fmtEUR(D.value)}`) : null)),
    h('div', { class: 'pcfoot' }, h('span', null, nm(s)), h('i'), h('span', null, `${D.i + 1} / ${D.n}`)),
    ...LY.slice(3));
}
const cl0 = (s, D) => { const c = s.w.clubs[D.club]; return c && U.crest ? h('span', { class: 'pcbcrest' }, U.crest(c, 44)) : null; };
// 두께: 같은 모양 판을 앞뒤 사이에 겹쳐 쌓는다
// v61: 두께는 일정한 판이 아니라 모서리가 둥글게 깎인 단면 — 가운데가 가장 넓고 앞뒤 면 쪽으로 갈수록 안으로 들어간다(경사).
//  조각마다 크기·밝기를 다르게: 앞쪽 경사면은 빛을 받아 밝고, 뒤쪽은 어둡다
const TH = 4.4, EDGE = (() => { const A = [], n = 10; for (let i = -n; i <= n; i++) { const u = Math.abs(i) / n, z = i / n * TH * .985, sc = 1 - .03 * Math.pow(u, 2.2), br = (.58 + .5 * Math.cos(u * Math.PI / 2)) * (i > 0 ? 1.08 : i < 0 ? .86 : 1); A.push([z, sc, br]); } return A; })();
U.card3d = function (s, D, opt) {
  opt = opt || {};
  const tk = tierOf(D.ovr, D.best), T = D.sp ? D.sp.th : TIERS[tk];
  const card = h('div', { class: 'pc3' + (T.dark ? ' dark' : '') + (D.sp ? ' sp ' + D.sp.cls : ' t-' + tk) + lookCls(D), style: Object.assign({ '--pa': T.a, '--pb': T.b, '--pe': T.e, '--pi': T.ink, '--foil': T.foil, '--cc': D.c1 || '#3987e5' }, D.sp ? { '--spbg': T.bg } : {}) },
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
function cutBg(im, tol, opt) {
  opt = opt || {};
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
  const flood = () => { while (qh < qt) { const i = q[qh++], X = i % W, Y = (i / W) | 0; if (X > 0) seed(i - 1); if (X < W - 1) seed(i + 1); if (Y > 0) seed(i - W); if (Y < H - 1) seed(i + W); } };
  flood();
  // v79: 직접 누른 곳(팔과 몸통 사이 같은 빈틈)에서도 같은 세기로 채워 지운다
  for (const [u, v] of opt.seeds || []) { const X = Math.round(clamp(u, 0, 1) * (W - 1)), Y = Math.round(clamp(v, 0, 1) * (H - 1)), i = Y * W + X; if (!mark[i]) { const d0 = dist(i); if (d0 <= T * 2.2) { const T0 = Math.max(T, d0 + 8); const sd = j => { if (!mark[j] && dist(j) <= T0) { mark[j] = 1; q[qt++] = j; } }; mark[i] = 1; q[qt++] = i; while (qh < qt) { const j = q[qh++], x2 = j % W, y2 = (j / W) | 0; if (x2 > 0) sd(j - 1); if (x2 < W - 1) sd(j + 1); if (y2 > 0) sd(j - W); if (y2 < H - 1) sd(j + W); } } } }
  // v79: 안쪽 빈틈 자동 — 가장자리와 이어지지 않았지만 배경색과 거의 같고 고른(얼룩 없는) 덩어리는 지운다 (옷의 흰 부분은 주름·그림자로 고르지 않아 남는다)
  if (opt.holes !== false) { const seen = new Uint8Array(N), comp = new Int32Array(N), Tin = T * .7, minA = Math.max(40, N * .0005), maxA = N * .12;
    for (let s0 = 0; s0 < N; s0++) { if (mark[s0] || seen[s0] || dist(s0) > Tin) continue;
      let n = 0, sum = 0, sq = 0; comp[n++] = s0; seen[s0] = 1;
      for (let h2 = 0; h2 < n; h2++) { const j = comp[h2], dj = dist(j); sum += dj; sq += dj * dj; const x2 = j % W, y2 = (j / W) | 0;
        for (const k of [x2 > 0 ? j - 1 : -1, x2 < W - 1 ? j + 1 : -1, y2 > 0 ? j - W : -1, y2 < H - 1 ? j + W : -1]) if (k >= 0 && !seen[k] && !mark[k] && dist(k) <= Tin) { seen[k] = 1; comp[n++] = k; } }
      const mean = sum / n, sd2 = Math.sqrt(Math.max(0, sq / n - mean * mean));
      if (n >= minA && n <= maxA && mean <= T * .42 && sd2 <= T * .2) for (let h2 = 0; h2 < n; h2++) mark[comp[h2]] = 1; } }
  let cut = 0;
  for (let i = 0; i < N; i++) { if (mark[i]) { P[i * 4 + 3] = 0; cut++; continue; }
    const X = i % W, Y = (i / W) | 0, nb = (X > 0 && mark[i - 1]) || (X < W - 1 && mark[i + 1]) || (Y > 0 && mark[i - W]) || (Y < H - 1 && mark[i + W]);
    if (nb) { const a = Math.max(0, Math.min(1, (dist(i) - T * .55) / (T * .9))); P[i * 4 + 3] = Math.round(P[i * 4 + 3] * a); } }
  x.putImageData(D, 0, 0); cv._cut = cut / N; return cv;
}
U._cutBg = cutBg; // 테스트용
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
  let src = srcOf(s, card.imgSrc) || (srcs.length ? srcs[0][1] : null), im = null, cutIm = null, z = card.imgZ || 1, ox = card.imgX || 0, oy = card.imgY || 0, br = card.imgB || 100, bw = card.imgG || 0, cut = card.imgCut !== 0, tol = card.imgT || (card.imgCut == null ? 12 : 40), /* v82: 배경 지우기는 직접 끄지 않는 한 켜짐 (기본 가장 약한 단계) */ holes = card.imgH !== 0, seeds = (card.imgS || []).slice(), wand = false;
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
      try { cutIm = cutBg(im, tol, { holes, seeds }); info.textContent = `배경 ${Math.round(cutIm._cut * 100)}% 지움${cutIm._cut < .05 ? ' · 배경이 단색이 아니면 잘 지워지지 않습니다' : ''}`; } catch (e) { cutIm = null; info.textContent = '이 사진은 배경을 지울 수 없습니다.'; } };
    const use = async (u, keep) => { src = u; im = u ? await loadImg(u) : null; if (!keep) { z = 1; ox = 0; oy = 0; zr.value = 1; } mkCut(); draw(); };
    let dg = null;
    cv.addEventListener('pointerdown', e => {
      if (wand && cut && im) { const r = cv.getBoundingClientRect(), f = W / r.width, cx = (e.clientX - r.left) * f, cy = (e.clientY - r.top) * f, iw = im.naturalWidth, ih = im.naturalHeight, base = Math.max(W / iw, H / ih), w = iw * base * z, hh = ih * base * z;
        const u = (cx - ((W - w) / 2 + ox)) / w, v = (cy - ((H - hh) / 2 + oy)) / hh; if (u >= 0 && u <= 1 && v >= 0 && v <= 1) { seeds.push([Math.round(u * 1000) / 1000, Math.round(v * 1000) / 1000]); mkCut(); draw(); undoB.disabled = false; } return; }
      dg = { x: e.clientX, y: e.clientY, ox, oy }; try { cv.setPointerCapture(e.pointerId); } catch (er) { /* */ } });
    cv.addEventListener('pointermove', e => { if (!dg) return; const r = cv.getBoundingClientRect(), f = W / r.width; ox = dg.ox + (e.clientX - dg.x) * f; oy = dg.oy + (e.clientY - dg.y) * f; draw(); });
    cv.addEventListener('pointerup', () => { dg = null; }); cv.addEventListener('pointercancel', () => { dg = null; });
    cv.addEventListener('wheel', e => { e.preventDefault(); z = clamp(z * (e.deltaY < 0 ? 1.06 : 1 / 1.06), 1, 4); zr.value = z; draw(); }, { passive: false });
    const zr = h('input', { type: 'range', min: 1, max: 4, step: .01, value: z, oninput: e => { z = +e.target.value; draw(); } });
    const brr = h('input', { type: 'range', min: 60, max: 140, step: 1, value: br, oninput: e => { br = +e.target.value; draw(); } });
    const bwr = h('input', { type: 'range', min: 0, max: 100, step: 1, value: bw, oninput: e => { bw = +e.target.value; draw(); } });
    const tr = h('input', { type: 'range', min: 12, max: 90, step: 1, value: tol, disabled: cut ? null : true, onchange: e => { tol = +e.target.value; mkCut(); draw(); } });
    const cb = h('input', { type: 'checkbox', checked: cut ? true : null, onchange: e => { cut = e.target.checked; tr.disabled = !cut; hb.disabled = !cut; wandB.disabled = !cut; mkCut(); draw(); } });
    const hb = h('input', { type: 'checkbox', checked: holes ? true : null, disabled: cut ? null : true, onchange: e => { holes = e.target.checked; mkCut(); draw(); } });
    const wandB = h('button', { class: 'btn sm ghost', disabled: cut ? null : true, onclick: () => { wand = !wand; wandB.classList.toggle('on', wand); wandB.textContent = wand ? '누른 곳 지우기: 켜짐' : '누른 곳 지우기'; cv.style.cursor = wand ? 'crosshair' : ''; } }, '누른 곳 지우기');
    const undoB = h('button', { class: 'btn sm ghost', disabled: seeds.length ? null : true, onclick: () => { seeds.pop(); undoB.disabled = !seeds.length; mkCut(); draw(); } }, '되돌리기');
    const pick = h('div', { class: 'pcedsrc' }, ...srcs.slice(0, 12).map(([l, u]) => h('button', { class: 'pcedth', title: l, onclick: () => use(u) }, h('img', { src: u, alt: '' }), h('small', null, l))),
      h('button', { class: 'pcedth up', onclick: async () => { const u = await pickFile(); if (u) use(await shrink(u, 1000)); } }, h('i', null, '+'), h('small', null, '새 사진')),
      h('button', { class: 'pcedth up', title: '\'사진 복사\'로 복사한 사진(위치·확대·배경 지우기 그대로) 또는 클립보드 이미지 붙여넣기 · Ctrl/⌘+V도 됩니다', onclick: async () => { if (U._cardClip) return pasteClip(U._cardClip); const u = U.pasteUrl ? await U.pasteUrl() : null; if (u) use(await shrink(u, 1000)); } }, h('i', null, '⎘'), h('small', null, '붙여넣기')));
    // v79.3: 사진 복사 — 지금 사진과 맞춘 위치·확대·밝기·배경 지우기를 함께 복사해, 다른 카드 편집에서 '붙여넣기' 한 번으로 똑같이
    const pasteClip = async c => { z = c.z; ox = c.ox; oy = c.oy; br = c.br; bw = c.bw; cut = c.cut; tol = c.tol; holes = c.holes; seeds = c.seeds.slice();
      try { zr.value = z; brr.value = br; bwr.value = bw; cb.checked = cut; tr.value = tol; tr.disabled = !cut; hb.checked = holes; hb.disabled = !cut; wandB.disabled = !cut; undoB.disabled = !seeds.length; } catch (e) { /* */ }
      await use(c.src, true); toast('복사한 사진을 붙여넣었습니다. 저장을 누르면 이 카드에 적용됩니다.'); };
    const copyB = h('button', { class: 'btn sm ghost', onclick: async () => { if (!src) return toast('복사할 사진이 없습니다.');
      U._cardClip = { src, z, ox, oy, br, bw, cut, tol, holes, seeds: seeds.slice() };
      try { const out = document.createElement('canvas'); out.width = W * K; out.height = H * K; paint(out.getContext('2d'), K, false); try { U._cardClip.url = out.toDataURL('image/webp', .92); } catch (e) { /* */ } if (navigator.clipboard && window.ClipboardItem) navigator.clipboard.write([new ClipboardItem({ 'image/png': new Promise(r => out.toBlob(r, 'image/png')) })]).catch(() => {}); } catch (e) { /* 클립보드 권한이 없으면 앱 안에서만 */ }
      toast('사진을 복사했습니다. 다른 카드의 사진 편집에서 \'붙여넣기\'를 누르세요.'); } }, '사진 복사');
    const onPaste = async e => { if (!cv.isConnected) { document.removeEventListener('paste', onPaste); return; } const u = U.pasteFromEvent ? await U.pasteFromEvent(e) : null; if (u) { e.preventDefault(); use(await shrink(u, 1000)); } };
    document.addEventListener('paste', onPaste); const cl0 = close; close = (...a) => { document.removeEventListener('paste', onPaste); return cl0(...a); };
    // v73: 앨범 사진도 고를 수 있다 (고르면 긴 변 1000px로 줄여 카드에 씀)
    if (U.albumList) for (const e of U.albumList(s).slice(-12).reverse()) { const im0 = h('img', { alt: '' }); U.albumThumb(s, e.id).then(u => { if (u) im0.src = u; }); pick.insertBefore(h('button', { class: 'pcedth', title: `앨범 · ${e.cap || e.age + '세'}`, onclick: async () => { const u = await U.albumFull(s, e.id); if (u) use(await shrink(u, 1000)); } }, im0, h('small', null, `앨범 ${e.age}세`)), pick.lastChild); }
    const save = () => { const out = document.createElement('canvas'); out.width = W * K; out.height = H * K; paint(out.getContext('2d'), K, false); let url = null;
      let alpha = cut; if (!alpha) { try { const d = out.getContext('2d').getImageData(0, 0, out.width, out.height).data; for (let i = 3; i < d.length; i += 4 * 97) if (d[i] < 250) { alpha = true; break; } } catch (e) { /* */ } } // v73: 투명 배경 사진은 JPEG로 바꾸면 검은 네모가 생긴다
      try { url = alpha ? out.toDataURL('image/webp', .92) : out.toDataURL('image/jpeg', .9); if (alpha && !/^data:image\/webp/.test(url)) url = out.toDataURL('image/png'); } catch (e) { toast('이 사진은 쓸 수 없습니다.'); return; }
      Object.assign(card, { img: im ? url : null, imgSrc: srcRef(s, src), imgZ: z, imgX: ox, imgY: oy, imgB: br, imgG: bw, imgCut: cut ? 1 : 0, imgA: alpha ? 1 : 0, imgT: tol, imgH: holes ? 1 : 0, imgS: seeds.length ? seeds : undefined }); U.save && U.save(); toast('카드 사진을 바꿨습니다.'); close(); after && after(); };
    setTimeout(() => use(src, true), 0);
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '카드 사진 편집'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, `${card.clubName || ''} 카드`)),
      h('div', { class: 'body pcedbody' }, h('div', { class: 'pcedl' }, gbox, h('small', { class: 'mute' }, '눈금자(위·왼쪽)를 끌어 가이드 선을 만들고, 선을 끌어 옮기거나 밖으로 끌어내 지웁니다. 가이드는 모든 카드에 똑같이 보입니다.'), h('div', { class: 'pcgbtn' }, h('small', { class: 'mute' }, '실루엣'), ...gbtn), info, h('small', { class: 'mute' }, '끌어서 위치 · 휠·슬라이더로 확대. 실루엣에 얼굴·어깨를 맞추면 카드마다 위치가 같아집니다. 이 카드에만 적용됩니다.')),
        h('div', { class: 'pcedr' }, h('div', { class: 'pcedh' }, '사진 고르기'), pick,
          h('label', { class: 'pcedck' }, cb, h('span', null, '배경 지우기 (흰색·단색 배경)')), h('label', { class: 'pcedrg' }, h('span', null, '세기'), tr),
          h('label', { class: 'pcedck' }, hb, h('span', null, '안쪽 빈틈도 지우기 (팔과 몸 사이 등)')), h('div', { class: 'pcgbtn' }, wandB, undoB, h('small', { class: 'mute' }, '켜고 사진에서 남은 배경을 누르면 그 부분을 지웁니다')),
          h('label', { class: 'pcedrg' }, h('span', null, '확대'), zr), h('label', { class: 'pcedrg' }, h('span', null, '밝기'), brr), h('label', { class: 'pcedrg' }, h('span', null, '흑백'), bwr),
          h('div', { class: 'pcedact' }, h('button', { class: 'btn sm', onclick: save }, '저장'), copyB, card.img ? h('button', { class: 'btn sm ghost', onclick: () => { Object.assign(card, { img: null, imgSrc: null }); U.save && U.save(); close(); after && after(); } }, '기본 사진으로') : null, h('button', { class: 'btn sm ghost', onclick: () => close() }, '취소'))))];
  }, { cls: 'pcedbox' });
};
// ---------- v73 특별 카드: 우승·수상마다 한 장 — 종류마다 고유한 디자인, 눌러서 3D로 보고 사진도 따로 ----------
// th: 카드 색 (a·b·e 금속 테두리, ink 글자, foil 반짝임, bg 앞면 배경)
const SPT = {
  // 우승
  league: { en: 'CHAMPIONS', ko: '리그 우승', a: '#0d3b24', b: '#3fae73', e: '#04140c', ink: '#f6e7b4', foil: .9, dark: 1, bg: 'repeating-radial-gradient(circle at 50% 118%,rgba(255,214,120,.13) 0 2px,transparent 2px 17px),radial-gradient(120% 70% at 50% 0,#3fae73 0,#0f4a2c 46%,#04140c 100%)' },
  cup: { en: 'CUP WINNERS', ko: '컵 우승', a: '#5a0614', b: '#e0233f', e: '#2a0209', ink: '#fff3ee', foil: .7, dark: 1, bg: 'repeating-linear-gradient(125deg,rgba(255,255,255,.09) 0 9px,transparent 9px 26px),linear-gradient(160deg,#e0233f,#6a0718 58%,#2a0209)' },
  lcup: { en: 'LEAGUE CUP', ko: '리그컵 우승', a: '#053a3a', b: '#18a7a0', e: '#021818', ink: '#eafffd', foil: .7, dark: 1, bg: 'repeating-linear-gradient(55deg,rgba(255,255,255,.08) 0 8px,transparent 8px 24px),linear-gradient(160deg,#22c3b8,#0a5a5a 55%,#021818)' },
  cont: { en: 'CONTINENTAL NIGHTS', ko: '대륙 대회 우승', a: '#0a1a4a', b: '#3d6fe0', e: '#030a20', ink: '#eaf2ff', foil: 1, dark: 1, bg: 'radial-gradient(1.4px 1.4px at 18% 22%,#fff,transparent),radial-gradient(1px 1px at 72% 14%,#fff,transparent),radial-gradient(1.2px 1.2px at 84% 40%,#cfe0ff,transparent),radial-gradient(1px 1px at 30% 48%,#fff,transparent),radial-gradient(1.3px 1.3px at 58% 30%,#e8f0ff,transparent),radial-gradient(60% 40% at 50% 36%,rgba(110,170,255,.45),transparent 70%),linear-gradient(172deg,#2550c8,#0a1a4a 55%,#030a20)' },
  // 시즌 상
  boot: { en: 'GOLDEN BOOT', ko: '득점왕', a: '#14100a', b: '#6b5428', e: '#070504', ink: '#f4d68a', foil: 1, dark: 1, bg: 'repeating-linear-gradient(115deg,rgba(240,200,110,.13) 0 2px,transparent 2px 13px),radial-gradient(80% 50% at 50% 30%,rgba(240,200,110,.28),transparent 70%),linear-gradient(160deg,#2c2414,#0b0905 62%)' },
  assist: { en: 'PLAYMAKER', ko: '도움왕', a: '#2d5f86', b: '#e2f4ff', e: '#16354d', ink: '#0b2236', foil: .6, bg: 'repeating-linear-gradient(90deg,rgba(255,255,255,.18) 0 1px,transparent 1px 18px),linear-gradient(160deg,#eaf7ff,#8cc2e6 55%,#2d5f86)' },
  mvp: { en: 'PLAYER OF THE YEAR', ko: '올해의 선수', a: '#22074a', b: '#ff57dc', e: '#12032a', ink: '#ffffff', foil: 1, dark: 1, bg: 'radial-gradient(70% 45% at 70% 20%,rgba(255,120,230,.55),transparent 70%),linear-gradient(155deg,#ff57dc,#7a1fd1 46%,#22074a)' },
  pfa: { en: "PLAYERS' PLAYER", ko: '선수협회 올해의 선수', a: '#20104a', b: '#8f6bff', e: '#0e0624', ink: '#ffffff', foil: .9, dark: 1, bg: 'repeating-linear-gradient(140deg,rgba(255,255,255,.07) 0 3px,transparent 3px 16px),linear-gradient(155deg,#a58bff,#4a2bb8 48%,#160a3a)' },
  young: { en: 'YOUNG STAR', ko: '영플레이어', a: '#04202e', b: '#22f0c8', e: '#021018', ink: '#eafffb', foil: .9, dark: 1, bg: 'linear-gradient(180deg,transparent 58%,rgba(34,240,200,.22) 58% 59%,transparent 59%),radial-gradient(60% 40% at 50% 30%,rgba(34,240,200,.4),transparent 70%),linear-gradient(160deg,#18c9a8,#0b5f70 46%,#04202e)' },
  tots: { en: 'TEAM OF THE SEASON', ko: '올해의 팀', a: '#081a55', b: '#4aa3ff', e: '#040d2c', ink: '#ffffff', foil: 1, dark: 1, bg: 'repeating-linear-gradient(100deg,rgba(255,255,255,.11) 0 1px,transparent 1px 21px),radial-gradient(70% 45% at 50% 24%,rgba(140,200,255,.5),transparent 70%),linear-gradient(160deg,#4aa3ff,#1446c8 46%,#081a55)' },
  potm: { en: 'PLAYER OF THE MONTH', ko: '이달의 선수', a: '#1b0a4a', b: '#9b6bff', e: '#0c0526', ink: '#ffffff', foil: .8, dark: 1, bg: 'repeating-radial-gradient(circle at 50% 30%,rgba(255,255,255,.06) 0 2px,transparent 2px 14px),linear-gradient(160deg,#9b6bff,#4b23b8 50%,#1b0a4a)' },
  gotm: { en: 'GOAL OF THE MONTH', ko: '이달의 골', a: '#5a1500', b: '#ffb347', e: '#2a0a00', ink: '#fff6ea', foil: .8, dark: 1, bg: 'repeating-linear-gradient(165deg,rgba(255,255,255,.12) 0 3px,transparent 3px 11px,rgba(255,255,255,.06) 11px 13px,transparent 13px 30px),linear-gradient(160deg,#ffb347,#f0601f 46%,#5a1500)' },
  fanv: { en: "FANS' CHOICE", ko: '팬 선정 올해의 선수', a: '#4a0420', b: '#ff7aa8', e: '#240210', ink: '#ffffff', foil: .8, dark: 1, bg: 'radial-gradient(50% 30% at 30% 20%,rgba(255,255,255,.22),transparent 70%),linear-gradient(160deg,#ff7aa8,#d81b60 50%,#4a0420)' },
  ballon: { en: 'GOLDEN BALL', ko: '발롱도르', a: '#c9a85a', b: '#fffaf0', e: '#8a6a24', ink: '#3a2a06', foil: 1, bg: 'radial-gradient(55% 35% at 50% 28%,rgba(255,226,140,.65),transparent 72%),repeating-linear-gradient(45deg,rgba(201,168,90,.14) 0 1px,transparent 1px 12px),repeating-linear-gradient(-45deg,rgba(201,168,90,.14) 0 1px,transparent 1px 12px),linear-gradient(160deg,#fffaf0,#f1e3bf 52%,#c9a85a)' },
  // 경기 활약 (v74)
  totw: { en: 'TEAM OF THE WEEK', ko: '이주의 팀', a: '#0c0c0e', b: '#3a3a40', e: '#050506', ink: '#f0d78c', foil: .85, dark: 1, bg: 'repeating-linear-gradient(135deg,rgba(240,215,140,.07) 0 1px,transparent 1px 9px),radial-gradient(80% 50% at 50% 22%,rgba(255,255,255,.12),transparent 70%),linear-gradient(160deg,#34343a,#111114 58%,#050506)' },
  motm: { en: 'MATCH HERO', ko: '경기 최우수 (컵)', a: '#431407', b: '#ff8a3d', e: '#220a03', ink: '#fff4ea', foil: .8, dark: 1, bg: 'repeating-linear-gradient(60deg,rgba(255,255,255,.08) 0 2px,transparent 2px 18px),repeating-linear-gradient(-60deg,rgba(255,255,255,.08) 0 2px,transparent 2px 18px),linear-gradient(160deg,#ff8a3d,#c2410c 55%,#431407)' },
  hat: { en: 'HAT-TRICK', ko: '해트트릭', a: '#1a0408', b: '#e11d48', e: '#0a0204', ink: '#ffe9ee', foil: .85, dark: 1, bg: 'linear-gradient(118deg,transparent 30%,rgba(255,255,255,.14) 30% 34%,transparent 34% 44%,rgba(255,255,255,.14) 44% 48%,transparent 48% 58%,rgba(255,255,255,.14) 58% 62%,transparent 62%),linear-gradient(160deg,#e11d48,#5b0716 55%,#1a0408)' },
  debut: { en: 'FIRST GOAL', ko: '데뷔골', a: '#0f5132', b: '#d8fff0', e: '#073020', ink: '#0b2a1d', foil: .6, bg: 'radial-gradient(60% 40% at 50% 28%,rgba(255,255,255,.7),transparent 70%),repeating-linear-gradient(0deg,rgba(15,81,50,.07) 0 1px,transparent 1px 14px),linear-gradient(170deg,#f2fff9,#9ee8c6 55%,#2f8f66)' },
  cent: { en: 'CENTURION', ko: '센추리온', a: '#2e1609', b: '#e8b07a', e: '#170b04', ink: '#fff2e2', foil: .9, dark: 1, bg: 'repeating-radial-gradient(ellipse at 50% 130%,rgba(255,220,170,.12) 0 2px,transparent 2px 22px),linear-gradient(160deg,#e8b07a,#8a4b22 55%,#2e1609)' },
  fstar: { en: 'FUTURE STAR', ko: '퓨처 스타', a: '#1e0a3c', b: '#b6ff3a', e: '#0e051e', ink: '#f4ffe0', foil: 1, dark: 1, bg: 'radial-gradient(1.3px 1.3px at 22% 30%,#f4ffe0,transparent),radial-gradient(1.2px 1.2px at 76% 18%,#f4ffe0,transparent),radial-gradient(1px 1px at 64% 44%,#f4ffe0,transparent),linear-gradient(200deg,rgba(182,255,58,.0) 40%,rgba(182,255,58,.35) 41% 43%,rgba(182,255,58,0) 44%),linear-gradient(160deg,#7c3aed,#3b0f7a 50%,#1e0a3c)' },
  eoae: { en: 'END OF AN ERA', ko: '한 시대의 끝', a: '#2a1446', b: '#ffb08a', e: '#140a22', ink: '#fff5ee', foil: .8, dark: 1, bg: 'radial-gradient(70% 30% at 50% 62%,rgba(255,190,140,.55),transparent 70%),linear-gradient(180deg,#5b8def 0%,#b46fd6 40%,#ff9a76 62%,#2a1446 100%)' },
  globe: { en: 'GLOBETROTTER', ko: '글로브트로터', a: '#063b3b', b: '#2fd4c0', e: '#031d1d', ink: '#eafffb', foil: .8, dark: 1, bg: 'repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px 22px),repeating-radial-gradient(ellipse 60% 100% at 50% 50%,rgba(255,255,255,.06) 0 1px,transparent 1px 26px),linear-gradient(160deg,#2fd4c0,#0b6464 55%,#031d1d)' },
  shape: { en: 'SHAPESHIFTER', ko: '셰이프시프터', a: '#102a43', b: '#f0abfc', e: '#081522', ink: '#ffffff', foil: 1, dark: 1, bg: 'linear-gradient(135deg,rgba(240,171,252,.55) 0 49.5%,rgba(34,211,238,.55) 50.5% 100%),linear-gradient(160deg,#3b1d5a,#0f2a44)' },
  // 국가대표 (v74)
  ntc: { en: 'INTERNATIONAL', ko: '국가대표', a: '#0a1630', b: '#4b6cb7', e: '#050b18', ink: '#f3e7c4', foil: .9, dark: 1, bg: 'repeating-linear-gradient(45deg,rgba(243,231,196,.06) 0 1px,transparent 1px 14px),repeating-linear-gradient(-45deg,rgba(243,231,196,.06) 0 1px,transparent 1px 14px),radial-gradient(70% 45% at 50% 22%,rgba(120,150,230,.35),transparent 70%),linear-gradient(165deg,#1d3264,#0a1630 58%,#050b18)' },
  nt: { en: 'NATIONAL HERO', ko: '국가대표 우승', a: '#3a0812', b: '#a0182c', e: '#1c040a', ink: '#ffe6ad', foil: .9, dark: 1, bg: 'linear-gradient(118deg,transparent 54%,rgba(255,206,110,.32) 54% 58%,transparent 58%),linear-gradient(165deg,#b01e34,#3a0812 62%,#1c040a)' },
  ntdeb: { en: 'INTERNATIONAL DEBUT', ko: 'A매치 데뷔', a: '#0b1d3a', b: '#e9eef8', e: '#05101f', ink: '#0b1d3a', foil: .6, bg: 'linear-gradient(90deg,transparent 46%,rgba(11,29,58,.12) 46% 54%,transparent 54%),radial-gradient(60% 40% at 50% 28%,#fff,transparent 70%),linear-gradient(170deg,#ffffff,#c9d6ee 55%,#6d86b8)' },
  ntgoal: { en: 'FIRST INTERNATIONAL GOAL', ko: 'A매치 첫 골', a: '#0a1630', b: '#e7c46b', e: '#050b18', ink: '#fff6dc', foil: .9, dark: 1, bg: 'radial-gradient(55% 35% at 50% 30%,rgba(231,196,107,.45),transparent 70%),linear-gradient(165deg,#22386e,#0a1630 60%)' },
  ntcap: { en: 'CENTURY CLUB', ko: 'A매치 기록', a: '#062a20', b: '#d4af37', e: '#031510', ink: '#fbefc2', foil: 1, dark: 1, bg: 'repeating-radial-gradient(circle at 50% 30%,rgba(212,175,55,.1) 0 1px,transparent 1px 12px),linear-gradient(160deg,#0e5a44,#062a20 55%,#031510)' },
  rtg: { en: 'ROAD TO GLORY', ko: '영광의 길', a: '#1a1033', b: '#ffd166', e: '#0d081a', ink: '#fff8e1', foil: .9, dark: 1, bg: 'linear-gradient(180deg,transparent 0 40%,rgba(255,209,102,.0) 40%),radial-gradient(40% 70% at 50% 100%,rgba(255,209,102,.45),transparent 70%),repeating-linear-gradient(90deg,rgba(255,209,102,.07) 0 1px,transparent 1px 20px),linear-gradient(170deg,#3a2a6e,#1a1033 60%)' }
};
const SPALIAS = { pfaY: 'young', other: 'potm' };
const spTheme = k => SPT[SPALIAS[k] || k] || SPT.potm;
const SPCLS = k => 'sp-' + (SPT[SPALIAS[k] || k] ? (SPALIAS[k] || k) : 'potm');
// 지난 시즌(기록) + 이번 시즌(진행 중) 우승·수상 + v74: 경기 기록에서 뽑는 카드(이주의 팀·컵 경기 최우수·해트트릭·데뷔골·센추리온·국가대표)와 시즌 기록에서 뽑는 카드(퓨처 스타·셰이프시프터·한 시대의 끝·글로브트로터·영광의 길·국가대표 시즌)
const NTK = ['ntc', 'ntdeb', 'ntgoal', 'ntcap', 'rtg', 'nt'];
function allLogs(s) {
  const out = [];
  for (const r of s.hist || []) for (const x of r.log || []) out.push(Object.assign({ sy: r.y, cl: x.cl || r.club }, x));
  const ss = s.ss; if (ss && ss.matches) for (const m of ss.matches) { if (!m.played && !(m.d <= (s.w.cal ? s.w.cal.d : 0))) continue; out.push({ sy: s.w.year, cl: m.club || ss.club, d: m.d, c: m.comp, cn: m.compName, s: m.stage, o: m.oppName, p: m.played ? 1 : 0, r: m.rating || 0, g: m.played && m.st ? m.st.goals || 0 : 0, a: m.played && m.st ? m.st.assists || 0 : 0, mo: m.motm ? 1 : 0, mi: m.min || 0, cur: 1 }); }
  return out.sort((a, b) => (a.d || 0) - (b.d || 0));
}
const natOf = (s, cid) => { const c = s.w.clubs[cid]; return c ? ((s.w.lg[c.lg] || {}).nation || c.nat) : null; };
function specials(s) {
  const out = [];
  const push = (x, r) => out.push(Object.assign({ club: r.club, sy: r.y, cn: r.cn, lgId: r.lgId }, x));
  for (const r of s.hist || []) {
    for (const t of r.trophies || []) push({ k: t.k, t: trTxt(t), y: t.y || r.label || r.y, tro: 1, lgId: r.lgId }, r);
    for (const a of r.awards || []) push({ k: a.k, t: trTxt(a), v: a.v, o: a.o, y: a.y || r.label || r.y }, r);
    if (r.ballon && r.ballon <= 10) push({ k: 'ballon', t: r.ballon === 1 ? '발롱도르 수상' : `발롱도르 ${r.ballon}위`, y: r.label || r.y, top: r.ballon }, r);
  }
  const ss = s.ss; if (ss && s.car) { const r = { club: ss.club || s.car.club, y: s.w.year, label: ss.label }; for (const t of ss.trophies || []) push({ k: t.k, t: trTxt(t), y: ss.label || s.w.year, cur: 1, tro: 1 }, r); for (const a of (ss.mAw || []).concat(ss.awards || [])) push({ k: a.k, t: trTxt(a), v: a.v, o: a.o, y: ss.label || s.w.year, cur: 1 }, r); }
  // 경기 기록
  const L = allLogs(s), capp = {}, cgl = {}, ntSeason = {}; let tg = 0, ta = 0, nta = 0, deb = 0, ntd = 0, ntg = 0;
  const clubNm = id => (s.w.clubs[id] || {}).name || '';
  const newR = x => s.rcal != null && x.d != null && x.d >= s.rcal; // v79: 평점 척도를 맞춘 뒤의 경기 (그 전 경기는 예전 기준)
  for (const x of L) {
    if (x.y || x.c === 'youth' || x.c === 'ntY' || !x.p) continue;
    const r = { club: x.cl, y: x.sy, cn: x.cn }, vs = x.o ? `vs ${x.o}` : '';
    if (x.c === 'nt') { nta++; ntSeason[x.sy] = (ntSeason[x.sy] || 0) + 1;
      if (!ntd) { ntd = 1; push({ k: 'ntdeb', t: 'A매치 데뷔', v: vs, d: x.d }, r); }
      if (x.g > 0 && !ntg) { ntg = 1; push({ k: 'ntgoal', t: 'A매치 첫 골', v: vs, d: x.d }, r); }
      if ([50, 100, 150].includes(nta)) push({ k: 'ntcap', t: `A매치 ${nta}경기`, v: nta >= 100 ? '센추리 클럽' : '', d: x.d }, r);
      if (x.g >= 3) push({ k: 'hat', t: '국가대표 해트트릭', v: `${vs} · ${x.g}골`, d: x.d }, r);
      continue; }
    capp[x.cl] = (capp[x.cl] || 0) + 1; ta++; cgl[x.cl] = (cgl[x.cl] || 0) + (x.g || 0); const tg0 = tg; tg += x.g || 0;
    if (x.g > 0 && !deb) { deb = 1; push({ k: 'debut', t: '프로 데뷔골', v: `${clubNm(x.cl)} ${vs}`, d: x.d }, r); }
    if (x.g >= 3) push({ k: 'hat', t: x.g >= 4 ? `${x.g}골 경기` : '해트트릭', v: `${vs} · ${x.cn || ''}`, d: x.d }, r);
    if (x.c === 'league' && x.r >= (newR(x) ? 8.1 : 8.7)) push({ k: 'totw', t: '이주의 팀', v: `${vs} · 평점 ${(+x.r).toFixed(1)}`, d: x.d }, r);
    if (x.c !== 'league' && x.mo && x.r >= (newR(x) ? 7.9 : 8)) push({ k: 'motm', t: `${x.cn || '컵'} 경기 최우수`, v: `${vs}${x.s ? ' · ' + x.s : ''} · 평점 ${(+x.r).toFixed(1)}`, d: x.d }, r);
    if ([100, 200, 300].includes(capp[x.cl])) push({ k: 'cent', t: `${clubNm(x.cl)} ${capp[x.cl]}경기`, v: '한 구단 출전 기록', d: x.d }, r);
    if (cgl[x.cl] >= 100 && cgl[x.cl] - (x.g || 0) < 100) push({ k: 'cent', t: `${clubNm(x.cl)} 100골`, v: '한 구단 득점 기록', d: x.d }, r);
    for (const n of [100, 200, 300, 400, 500]) if (tg0 < n && tg >= n) push({ k: 'cent', t: `통산 ${n}골`, v: '프로 통산', d: x.d }, r);
    if (ta === 500) push({ k: 'cent', t: '통산 500경기', v: '프로 통산', d: x.d }, r);
  }
  // 시즌 기록
  const H = (s.hist || []).filter(r => r.club); const nats = []; let run = 1;
  H.forEach((r, i) => { const pv = H[i - 1], nx = H[i + 1];
    if (r.age <= 21 && r.total && (r.total.apps || 0) >= 15 && (r.rating || 0) >= 7) push({ k: 'fstar', t: '퓨처 스타', v: `${r.age}세 · ${r.total.apps}경기 · 평점 ${(+r.rating).toFixed(2)}` }, r);
    if (pv && pv.pos && r.pos && pv.pos !== r.pos) push({ k: 'shape', t: `${pv.pos} → ${r.pos}`, v: '주 포지션 변경' }, r);
    run = pv && pv.club === r.club ? run + 1 : 1;
    if (nx && nx.club !== r.club && run >= 5 && nx.status !== 'loan') push({ k: 'eoae', t: `${r.clubName || clubNm(r.club)}에서 ${run}시즌`, v: '오래 뛴 구단을 떠나며' }, r);
    const n = natOf(s, r.club); if (n && !nats.includes(n)) { nats.push(n); if (nats.length === 3 || nats.length === 5) push({ k: 'globe', t: `${nats.length}개국 리그`, v: nats.map(z => C.natName ? C.natName(z) : z).join(' · ') }, r); }
    if (r.tourn && (r.tourn.won || /결승|4강|준결승/.test(r.tourn.stage || ''))) push({ k: 'rtg', t: `${r.tourn.name} ${r.tourn.won ? '우승' : r.tourn.stage}`, v: '국가대표 대회' }, r);
  });
  for (const y in ntSeason) out.push({ k: 'ntc', t: `국가대표 ${seasonL(+y)}`, v: `A매치 ${ntSeason[y]}경기`, club: null, sy: +y, y });
  const seen = new Set(); const raw = out.filter(x => { const k = spKey(x); if (seen.has(k)) return false; seen.add(k); return true; })
    .sort((a, b) => (a.sy - b.sy) || ((a.d || 1e9) - (b.d || 1e9)));
  return spGroup(s, raw);
}
// v79.4: 시즌마다 종류별로 한 장 — 이주의 팀·이달의 선수·경기 최우수처럼 여러 번 받은 상은 한 장으로 합치고 뒷면에 횟수·월·경기를 적는다
const baseT = t => String(t || '').replace(/\s*\((\d+)월\)\s*$/, '');
const fmtMD = d => { if (d == null || !C.ymd) return ''; const [, m, dd] = C.ymd(d); return `${m}월 ${dd}일`; };
function spGroup(s, raw) {
  const G = new Map(), res = [];
  for (const x of raw) { if (x.k === 'ntc') { res.push(x); continue; } const gk = x.k + '|' + x.sy + (x.tro ? '|' + baseT(x.t) : ''); /* 우승 트로피는 대회마다 따로 */ let g = G.get(gk); if (!g) { g = { k: x.k, sy: x.sy, club: x.club, y: x.y, tro: x.tro, cn: x.cn, lgId: x.lgId, cur: x.cur || (s.ss && s.w && x.sy === s.w.year ? 1 : 0), mem: [], gkey: 'G|' + gk }; G.set(gk, g); res.push(g); } g.mem.push(x); if (x.club && !g.club) g.club = x.club; }
  for (const g of G.values()) {
    const M = g.mem, n = M.length, last = M[M.length - 1];
    g.t = n > 1 ? `${baseT(M[0].t)} ×${n}` : M[0].t; g.top = last.top; g.o = last.o; g.d = n === 1 ? last.d : undefined; g.n = n;
    const mon = M.map(x => (String(x.t).match(/\((\d+)월\)/) || [])[1]).filter(Boolean);
    g.v = n === 1 ? (last.v || '') : mon.length === n ? `${mon.join('·')}월` : M.every(x => x.d != null) ? `${n}회 · ${fmtMD(M[0].d)} ~ ${fmtMD(last.d)}` : M.map(x => baseT(x.t)).filter((v, i, a) => a.indexOf(v) === i).slice(0, 3).join(' · ');
    g.list = n > 1 ? M.map(x => { const mo = (String(x.t).match(/\((\d+)월\)/) || [])[1]; return [mo ? `${mo}월` : x.d != null ? fmtMD(x.d) : baseT(x.t), mo ? (x.v || baseT(x.t)) : x.d != null ? (x.v || '') : (x.v || '')].filter(Boolean).join(' · '); }) : null;
  }
  spMigrate(s, [...G.values()]);
  return res;
}
// 예전 카드(합치기 전 키)의 사진·보관·스택을 합친 카드로 옮기고, 새로 생긴 카드는 지금 시즌 기본 프로필 사진(투명 배경 그대로)을 복사해 발급
function spMigrate(s, groups) {
  const W = s.wc; if (!W) return; const M = W.spc = W.spc || {}, A = W.spArc = W.spArc || {}, T = W.spStk = W.spStk || {};
  for (const g of groups) {
    if (M[g.gkey]) continue;
    const olds = g.mem.map(spKey).concat(g.gkey !== 'G|' + g.k + '|' + g.sy ? ['G|' + g.k + '|' + g.sy] : []), st = M[g.gkey] = { key: g.gkey, clubName: '' };
    const src = olds.map(k => M[k]).find(x => x && x.img); // 직접 바꾼 사진 우선
    if (src) { for (const k of ['img', 'imgSrc', 'imgZ', 'imgX', 'imgY', 'imgB', 'imgG', 'imgCut', 'imgA', 'imgT', 'imgH', 'imgS', 'lg']) if (src[k] != null) st[k] = src[k]; }
    else if (U.cardAutoCut) { try { const r = g.cur ? null : (s.hist || []).find(z => z.y === g.sy); const ph = g.cur ? (s.p.photoSrc || s.p.photo) : (r && typeof photoAt === 'function' ? photoAt(s, r.age, r.club) : null); if (ph) U.cardAutoCut(s, st, ph); } catch (e) { console.error(e); } } // v82: 새 특별 카드도 배경을 지운 사진으로 발급
    if (!src && g.cur && !st.img) { const ph = s.p.photo || s.p.photoSrc; if (ph) { const B = W.spImg = W.spImg || {}; let hk = 0; for (let i = 0; i < ph.length; i += Math.max(1, Math.floor(ph.length / 4000))) hk = (hk * 31 + ph.charCodeAt(i)) >>> 0; const ik = 'i' + hk.toString(36) + '_' + ph.length.toString(36); if (!B[ik]) B[ik] = ph; st.imgK = ik; } }
    if (olds.some(k => A[k])) A[g.gkey] = 1;
    const sk = olds.map(k => T[k]).find(Boolean); if (sk) T[g.gkey] = sk;
  }
}
const spKey = x => x.gkey || `${x.k}|${x.sy}|${x.t}${x.d ? '|' + x.d : ''}`;
const spStore = (s, key) => { const W = s.wc; const M = W.spc = W.spc || {}; return M[key] = M[key] || { key, clubName: '' }; };
// v79.5: 특별 카드의 대회 로고 — 우승은 대회 이름, 경기 카드는 그 경기 대회, 리그 시상은 그 시즌 리그
const LGAW = ['potm', 'totw', 'tots', 'boot', 'gboot', 'poty', 'ypoty', 'yp', 'assist', 'gk', 'cs', 'mvp', 'best11'];
function spComp(s, x) {
  if (!U.compLogoUrl) return null; const t = String(x.t || '').replace(/\s*×\d+$/, '');
  if (x.tro) { const nm = baseT(t).replace(/\s*(우승|준우승|정상)$/, ''); return U.compLogoUrl(nm) || (/리그|league/i.test(nm) && x.lgId ? U.compLogoUrl(x.lgId) : null); }
  const mem = x.mem || [x], cns = [...new Set(mem.map(z => z.cn).filter(Boolean))];
  if (cns.length === 1) { const L = U.compLogoUrl(cns[0]); if (L) return L; }
  if (cns.length > 1) return null; // 여러 대회에 걸친 카드는 로고 없이
  if (LGAW.includes(x.k) || /이달의|올해의|득점왕|도움왕|베스트|리그/.test(t)) { const r = (s.hist || []).find(z => z.y === x.sy && z.club === x.club), lg = (r && r.lgId) || x.lgId || ((s.w.clubs[x.club] || {}).lg); return lg ? U.compLogoUrl(lg) : null; }
  return null;
}
const modeOf = L => { const c = {}; for (const v of L) if (v) c[v] = (c[v] || 0) + 1; return Object.keys(c).sort((a, b) => c[b] - c[a])[0] || L[0]; };
// v79.3: 특별 카드 포지션 — 경기 카드(이주의 팀·경기 최우수 등)는 그 경기에 선 자리, 이달의 상은 그 달 가장 많이 선 자리, 시즌 카드는 그 시즌 가장 많이 선 자리
function spPos(s, x, r, cur) {
  const ms = cur ? ((s.ss && s.ss.matches) || []).filter(m => m.played).map(m => ({ d: m.d, pp: m.pp, mi: m.min || 90, cl: m.club })) : ((r && r.log) || []).filter(l => l.p).map(l => ({ d: l.d, pp: l.pp, mi: l.mi || 90, cl: l.cl }));
  const fb = cur ? s.p.pos : ((r && r.pos) || s.p.pos);
  if (x.d != null) { const m = ms.find(z => z.d === x.d); if (m && m.pp) return m.pp; }
  let L = ms.filter(z => z.pp && (!x.club || !z.cl || z.cl === x.club)); const mo = String(x.t || '').match(/\((\d+)월\)/);
  if (mo && C.ymd) { const M = +mo[1], L2 = L.filter(z => C.ymd(z.d)[1] === M); if (L2.length) L = L2; }
  if (!L.length) return fb; const cnt = {}; for (const z of L) cnt[z.pp] = (cnt[z.pp] || 0) + z.mi;
  return Object.entries(cnt).sort((a, b) => b[1] - a[1])[0][0];
}
// v79.3: 카드 위쪽 표기 — 영어 문구 대신 짧은 카드 이름
const SPCODE = { league: 'CHAMP', cup: 'CUP', lcup: 'LCUP', cont: 'CONT', nt: 'INTL', ballon: 'GOLD', golden: 'GOLD', mvp: 'POTY', pfa: 'PFA', fanv: 'FAN', club: 'CLUB', boot: 'BOOT', assist: 'ASST', glove: 'GLOVE', young: 'YNG', tots: 'TOTS', toty: 'TOTY', wxi: 'TOTY', potm: 'POTM', gotm: 'GOTM', totw: 'TOTW', motm: 'MOTM', hat: 'HAT', debut: 'DEBUT', cent: 'CEN', fstar: 'STAR', eoae: 'END', globe: 'GLOBE', shape: 'SHAPE', rtg: 'RTG', ntc: 'NTC', ntdeb: 'NDEB', ntgoal: 'NGOAL', ntcap: 'CAPS', puskas: 'GOAL', yashin: 'GK' };
const spCode = D => D.sp ? (SPCODE[D.sp.k] || String(D.sp.k || '').toUpperCase().slice(0, 5)) : '';
U.spData = function (s, i) {
  const L = specials(s); if (!L.length) return null; i = i == null || i < 0 ? L.length - 1 : Math.min(i, L.length - 1); const x = L[i], key = spKey(x), st = spStore(s, key), th = spTheme(x.k);
  const r = (s.hist || []).find(z => z.y === x.sy && z.club === x.club) || (s.hist || []).find(z => z.y === x.sy) || null, cur = !r;
  // v79: 특별 카드는 그 시점 OVR — 상을 받을 때 적어 둔 값, 없으면 경기 날짜 기준으로 그 뒤 매달 변화를 되돌린 값
  let ovr = cur ? C.ovrOf(s.p) : (r.ovr1 || r.ovr0 || C.ovrOf(s.p));
  if (x.o) ovr = x.o; else if (x.d != null) { const lg = cur ? ((s.wc.pfY && s.wc.pfY.y === x.sy && s.wc.pfY.log) || []).map(e => [e.d, e.dv || 0]) : (r.pfl || []); ovr -= lg.filter(e => e[0] > x.d).reduce((a, e) => a + e[1], 0); }
  ovr = Math.round(ovr); const cl = s.w.clubs[x.club] || {};
  const six = six0(s.p).map(([k, v]) => [k, Math.round(v - (C.ovrOf(s.p) - ovr))]);
  const ntk = NTK.includes(x.k), nat = s.p.nat;
  const stt = ntk ? ntStats(s, x.sy) : stintStats(s, { d: 0, y: x.sy, club: x.club }, { d: 1e9, y: x.sy });
  const photo = st.img || (st.imgK && s.wc.spImg && s.wc.spImg[st.imgK]) || (cur ? (s.p.photo || s.p.photoSrc) : photoAt(s, r.age, x.club));
  const NC = U.NATCOL && U.NATCOL[nat];
  const D = { i, n: L.length, now: cur, card: st, label: seasonL(x.sy), age: cur ? s.p.age : r.age, ovr, ovr0: ovr, pos: x.mem && x.mem.length > 1 ? modeOf(x.mem.map(z => spPos(s, z, r, cur))) : spPos(s, x.mem ? x.mem[0] : x, r, cur), club: ntk ? null : x.club, clubName: ntk ? `${C.natName ? C.natName(nat) : nat} 국가대표` : (cl.name || ''), c1: ntk ? (NC ? NC[0] : '#c8102e') : cl.c1, c2: cl.c2,
    six, t: stt.t, tro: [], aw: [], ballon: 0, best: 0, type: 'special', photo, comp: spComp(s, x), sp: { k: x.k, t: x.t, v: x.v || '', list: x.list || null, n: x.n || 1, en: th.en, ko: th.ko, cls: SPCLS(x.k), th }, key };
  D.cut = !!(st.img && (st.imgCut || st.imgA)) || isAlphaUrl(photo); st.clubName = `${th.ko}`;
  return D;
};
U.spList = s => specials(s);
// 작은 카드 (컬렉션 격자): OVR 바로 아래 포지션, 사진, 이름, 능력치 한 줄, 시즌·등급
function mini(s, D, onclick) {
  const t = D.sp ? null : tierOf(D.ovr, D.best), T = D.sp ? D.sp.th : TIERS[t], c = s.w.clubs[D.club];
  return h('button', { class: 'pccard' + (D.sp ? ' sp ' + D.sp.cls : ' t-' + t) + (T.dark ? ' dark' : '') + lookCls(D), style: Object.assign({ '--pa': T.a, '--pb': T.b, '--pi': T.ink }, D.sp ? { '--spbg': T.bg } : {}), title: D.sp ? `${D.sp.t} · ${D.label}` : `${D.clubName} · ${D.label} ${typeL(D.type)} · ${T.l}`, onclick },
    teamWm(s, D, 90), D.sp ? h('span', { class: 'rib' }, spCode(D)) : null,
    h('b', null, String(D.ovr)), h('span', { class: 'pos' }, D.pos), c && U.crest ? h('span', { class: 'cr' }, U.crest(c, 18)) : null,
    D.photo ? h('img', { src: D.photo, alt: '', class: D.cut ? 'cut' : '' }) : h('i', null, String(s.p.name || '?').slice(0, 1)),
    h('em', null, nm(s).slice(0, 16)),
    h('div', { class: 'msx' }, ...D.six.map(([k, v]) => h('span', null, h('small', null, k), String(Math.round(v))))),
    D.comp ? h('img', { class: 'mcomp' + (D.comp.dark ? ' dk' : ''), src: D.comp.url, alt: '' }) : null,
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
      const step = rv.querySelector('.pkstep'), seq = big ? [() => U.flag ? U.flag(s.p.nat, 96) : null, () => h('b', { class: 'pkpos' }, D.pos), () => cl && U.crest ? h('div', { class: 'pkcr' }, U.crest(cl, 110)) : null] : [];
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
const TXT = new Set(['SPAN', 'B', 'EM', 'SMALL', 'U', 'STRONG']), SZ = new Set(['width', 'height', 'inline-size', 'block-size', 'min-width', 'min-height']);
function inline(src, dst) {
  const cs = getComputedStyle(src), tx = (TXT.has(src.tagName) && cs.position !== 'absolute') || src.classList.contains('pcrib'); let t = ''; for (let i = 0; i < cs.length; i++) { const k = cs[i]; if (tx && SZ.has(k)) continue; t += `${k}:${cs.getPropertyValue(k)};`; } if (tx) t += 'white-space:nowrap;'; dst.setAttribute('style', t); // v74: 이미지 안 글꼴이 달라도 글자가 줄바꿈되거나 상자 밖으로 나가지 않게
  const a = [...src.children], b = [...dst.children]; for (let i = 0; i < a.length; i++) if (b[i]) inline(a[i], b[i]);
  for (const ps of PSEUDO) { const pc = getComputedStyle(src, ps), ct = pc.getPropertyValue('content'); if (!ct || ct === 'none' || ct === 'normal') continue; const el = document.createElement('span'); let u = ''; for (let i = 0; i < pc.length; i++) { const k = pc[i]; u += `${k}:${pc.getPropertyValue(k)};`; } el.setAttribute('style', u); el.textContent = ct.replace(/^["']|["']$/g, ''); if (ps === '::before') dst.insertBefore(el, dst.firstChild); else dst.appendChild(el); }
}
U.cardPng = async function (s, D, side) {
  const T = D.sp ? D.sp.th : TIERS[tierOf(D.ovr, D.best)], tk = tierOf(D.ovr, D.best);
  const face = side === 'back' ? back(s, D, T) : front(s, D, T);
  face.style.transform = 'none'; face.style.backfaceVisibility = 'visible';
  const box = h('div', { class: 'pc3 pcexport' + (T.dark ? ' dark' : '') + (D.sp ? ' sp ' + D.sp.cls : ' t-' + tk) + lookCls(D), style: Object.assign({ position: 'fixed', left: '-2000px', top: '0', width: '280px', height: '404px', transform: 'none', '--pa': T.a, '--pb': T.b, '--pe': T.e, '--pi': T.ink, '--foil': T.foil, '--cc': D.c1 || '#3987e5', '--fx': '30%', '--fy': '20%', '--gl': '.45', '--sh': '0px' }, D.sp ? { '--spbg': T.bg } : {}) }, face);
  document.body.append(box);
  await Promise.all([...box.querySelectorAll('img')].map(im => im.complete ? 0 : new Promise(r => { im.onload = im.onerror = r; })));
  const clone = box.cloneNode(true); inline(box, clone); box.remove();
  clone.style.position = 'static'; clone.style.left = '0'; clone.style.transform = 'none';
  const css = await fontCss(), K = 3, W = 280, H = 404;
  const xml = new XMLSerializer().serializeToString(clone);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W * K}" height="${H * K}" viewBox="0 0 ${W} ${H}"><style>${css}</style><foreignObject x="0" y="0" width="${W}" height="${H}"><div xmlns="http://www.w3.org/1999/xhtml" style="width:${W}px;height:${H}px">${xml}</div></foreignObject></svg>`;
  const url = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  const im = await new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = url; });
  try { if (im.decode) await im.decode(); } catch (e) { /* */ }
  const cv = document.createElement('canvas'); cv.width = W * K; cv.height = H * K; const x = cv.getContext('2d'); x.drawImage(im, 0, 0, W * K, H * K);
  // v79.4: 사파리는 SVG 안의 사진을 첫 그리기에서 빠뜨리는 일이 있어 잠깐 뒤 한 번 더 그린다
  await new Promise(r => setTimeout(r, 120)); x.clearRect(0, 0, W * K, H * K); x.drawImage(im, 0, 0, W * K, H * K);
  const blob = await new Promise(r => { try { cv.toBlob(r, 'image/png'); } catch (e) { r(null); } });
  if (!blob) throw new Error('canvas');
  return blob;
};
// v79.4: 이미지 저장 — 휴대폰은 공유 시트(사진에 저장), 그 밖에는 내려받기. 둘 다 안 되면 미리보기를 띄워 길게 눌러 저장
const dl = async (blob, name) => {
  const file = typeof File !== 'undefined' ? new File([blob], name, { type: blob.type || 'image/png' }) : null;
  const mobile = matchMedia && matchMedia('(pointer:coarse)').matches;
  if (mobile && file && navigator.canShare && navigator.canShare({ files: [file] })) { try { await navigator.share({ files: [file], title: name }); return 'share'; } catch (e) { if (e && e.name === 'AbortError') return 'cancel'; } }
  const url = URL.createObjectURL(blob);
  try { const a = document.createElement('a'); a.href = url; a.download = name; a.rel = 'noopener'; document.body.append(a); a.click(); setTimeout(() => a.remove(), 100); } catch (e) { /* */ }
  if (mobile) U.overlay(close => [h('div', { class: 'head' }, h('h2', null, '카드 이미지'), h('div', { class: 'mute', style: { fontSize: '12.5px' } }, '저장이 되지 않았다면 이미지를 길게 눌러 \'사진에 저장\'을 고르세요.')), h('div', { class: 'body', style: { display: 'grid', justifyItems: 'center', gap: '10px' } }, h('img', { src: url, alt: name, style: { width: 'min(78vw,320px)', borderRadius: '12px' } }), h('button', { class: 'btn sm', onclick: () => close() }, '닫기'))], { cls: 'pcdl' });
  else setTimeout(() => URL.revokeObjectURL(url), 30000);
  return 'dl';
};
U.saveImg = async (src, name) => { const b = typeof src === 'string' ? await (await fetch(src)).blob() : src; return dl(b, name); };
// ---------- 보기 창: ‹ › 로 넘기기, 뒤집기·돌리기·사진 편집·PNG. opt.sp = 특별 카드 목록 / opt.reveal = 카드팩 뜯기부터 ----------
// v79.4: 끌어서 스택에 넣고 빼기 (파일 옮기듯) — 길게 누르거나(터치) 끌기 시작(마우스)하면 카드가 손가락을 따라오고,
//  다른 카드 위에 놓으면 둘을 한 스택으로, 스택 위에 놓으면 그 스택에 넣기, '스택에서 빼기' 칸에 놓으면 빼기
let DRG = null, DRGon = false;
function stkDrag(s, grid, EM) {
  const W = s.wc;
  const tgtAt = (x, y) => { const e = document.elementFromPoint(x, y); return e ? e.closest('.pcout, [data-key], [data-stk]') : null; };
  const clear = g => { document.querySelectorAll('.pcdrop').forEach(e => e.classList.remove('pcdrop')); };
  const end = (ok, ev) => {
    const S0 = DRG; if (!S0) return; DRG = null; clearTimeout(S0.tm); const t = ok && S0.on ? tgtAt(ev.clientX, ev.clientY) : null;
    S0.grid.classList.remove('pcdragging'); if (S0.gh) S0.gh.remove(); if (S0.zone) S0.zone.remove(); clear();
    if (!ok || !S0.on) return;
    const T = W.spStk = W.spStk || {}, k = S0.key; let msg = '';
    const stkOf = e => { const z = e && (e.dataset.stk ? e : e.closest('[data-stk]')); return z && z.dataset.stk && z.dataset.stk !== 'null' ? z.dataset.stk : null; };
    if (t && t.classList.contains('pcout')) { if (T[k]) { delete T[k]; msg = '스택에서 뺐습니다.'; } }
    else if (t && t.dataset.key && t.dataset.key !== k && !t.closest('.pcstk')) { const k2 = t.dataset.key, sid = T[k2] || ('st' + Date.now().toString(36)); if (T[k] !== sid) { T[k2] = sid; T[k] = sid; msg = '한 스택으로 묶었습니다.'; } }
    else if (t && stkOf(t) && T[k] !== stkOf(t)) { T[k] = stkOf(t); msg = '스택에 넣었습니다.'; }
    if (!msg) return;
    const cnt = {}; for (const kk in T) cnt[T[kk]] = (cnt[T[kk]] || 0) + 1; for (const kk in T) if (cnt[T[kk]] < 2) delete T[kk]; // 한 장만 남은 스택은 푼다
    toast(msg); U.save && U.save(); U.stay();
  };
  const begin = () => { const D = DRG; if (!D) return; D.on = true; const r = D.el.getBoundingClientRect(); D.dx = D.x0 - r.left; D.dy = D.y0 - r.top;
    const gh = D.el.cloneNode(true); gh.classList.add('pcghost'); Object.assign(gh.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px', zIndex: 9999, pointerEvents: 'none', margin: 0 }); document.body.append(gh); D.gh = gh;
    D.grid.classList.add('pcdragging'); if ((W.spStk || {})[D.key]) { D.zone = h('div', { class: 'pcout' }, '여기에 놓으면 스택에서 빼기'); D.grid.prepend(D.zone); } if (navigator.vibrate) try { navigator.vibrate(12); } catch (e) { /* */ } };
  grid.addEventListener('pointerdown', ev => {
    if (EM.on || ev.button > 0) return; const el = ev.target.closest('[data-key]'); if (!el || !grid.contains(el)) return;
    DRG = { grid, el, key: el.dataset.key, x0: ev.clientX, y0: ev.clientY, on: false, touch: ev.pointerType !== 'mouse', id: ev.pointerId, begin, end };
    if (DRG.touch) DRG.tm = setTimeout(begin, 380);
  });
  grid.addEventListener('touchmove', e => { if (DRG && DRG.on) e.preventDefault(); }, { passive: false });
  grid.addEventListener('contextmenu', e => { if (DRG) e.preventDefault(); });
  if (!DRGon) { DRGon = true;
    window.addEventListener('pointermove', ev => { const D = DRG; if (!D || ev.pointerId !== D.id) return; const dx = ev.clientX - D.x0, dy = ev.clientY - D.y0;
      if (!D.on) { if (D.touch) { if (Math.hypot(dx, dy) > 10) { clearTimeout(D.tm); DRG = null; } return; } if (Math.hypot(dx, dy) > 7) D.begin(); else return; }
      D.gh.style.left = (ev.clientX - D.dx) + 'px'; D.gh.style.top = (ev.clientY - D.dy) + 'px';
      document.querySelectorAll('.pcdrop').forEach(e => e.classList.remove('pcdrop')); const e0 = document.elementFromPoint(ev.clientX, ev.clientY), t = e0 && e0.closest('.pcout, [data-key], [data-stk]'); if (t && t !== D.el && !D.el.contains(t)) (t.closest('.pcstk') || t).classList.add('pcdrop'); });
    window.addEventListener('pointerup', ev => { const D = DRG; if (!D || ev.pointerId !== D.id) return; const on = D.on; D.end(true, ev); if (on) { const kill = e => { e.stopPropagation(); e.preventDefault(); }; window.addEventListener('click', kill, { capture: true, once: true }); setTimeout(() => window.removeEventListener('click', kill, { capture: true }), 400); } });
    window.addEventListener('pointercancel', ev => { const D = DRG; if (D && ev.pointerId === D.id) D.end(false, ev); });
  }
  return grid;
}
// v79.3: 선수 카드 편집 막대 — 여러 장 골라 사진 한 번에 (올리기·붙여넣기·기본 사진)
function edBar1(s, list) {
  const E = U.st.pcedit1 = U.st.pcedit1 || { on: false, sel: {} };
  if (!E.on) return h('div', { class: 'pcedbar' }, h('button', { class: 'btn sm ghost', onclick: () => { E.on = true; E.sel = {}; U.stay(); } }, '편집'));
  const L = C.cards(s), idx = () => Object.keys(E.sel).filter(k => E.sel[k]).map(Number), n = idx().length, done = m => { toast(m); U.save && U.save(); U.stay(); };
  const setAll = o => { for (const i of idx()) if (L[i]) Object.assign(L[i], o); };
  return h('div', { class: 'pcedbar on' }, h('b', null, n ? `${n}장 선택` : '카드를 눌러 고르세요'),
    h('button', { class: 'btn sm ghost', onclick: () => { for (const d of list) E.sel[d.i] = true; U.stay(); } }, '모두 선택'),
    h('button', { class: 'btn sm ghost', disabled: n ? null : true, onclick: async () => { const u = await pickFile(); if (!u) return; setAll({ img: await shrink(u, 1000), imgSrc: null, imgZ: 1, imgX: 0, imgY: 0 }); done(`${n}장의 사진을 바꿨습니다.`); } }, '사진 올리기'),
    h('button', { class: 'btn sm ghost', disabled: n ? null : true, onclick: async () => { const c = U._cardClip; if (c && c.url) { setAll({ img: c.url, imgSrc: null, imgZ: c.z, imgX: c.ox, imgY: c.oy, imgCut: c.cut ? 1 : 0, imgA: 1 }); return done(`${n}장에 복사한 사진을 붙였습니다.`); } const u = U.pasteUrl ? await U.pasteUrl() : null; if (!u) return; setAll({ img: await shrink(u, 1000), imgSrc: null, imgZ: 1, imgX: 0, imgY: 0 }); done(`${n}장의 사진을 바꿨습니다.`); } }, '사진 붙여넣기'),
    h('button', { class: 'btn sm ghost', disabled: n ? null : true, onclick: () => { setAll({ img: null, imgSrc: null }); done(`${n}장을 기본 사진으로 되돌렸습니다.`); } }, '기본 사진으로'),
    h('button', { class: 'btn sm', onclick: () => { E.on = false; E.sel = {}; U.stay(); } }, '완료'));
}
// v79.3: 특별 카드 편집 막대 — 편집을 누르면 카드를 눌러 여러 장 고르고, 고른 카드에 한꺼번에
function edBar(s, SPF, EM, selN) {
  if (!EM.on) return h('div', { class: 'pcedbar' }, h('button', { class: 'btn sm ghost', onclick: () => { EM.on = true; EM.sel = {}; U.st.pcexp = null; U.stay(); } }, '편집'));
  const n = selN(), keys = () => Object.keys(EM.sel).filter(k => EM.sel[k]), W = s.wc;
  const done = msg => { if (msg) toast(msg); U.save && U.save(); U.stay(); };
  const imgAll = async u => { if (!u) return; const sm = await shrink(u, 1000); for (const k of keys()) Object.assign(spStore(s, k), { img: sm, imgX: 0, imgY: 0, imgZ: 1 }); done(`${n}장의 사진을 바꿨습니다.`); };
  return h('div', { class: 'pcedbar on' },
    h('b', null, n ? `${n}장 선택` : '카드를 눌러 고르세요'),
    h('button', { class: 'btn sm ghost', onclick: () => { for (const d of SPF) EM.sel[d.key] = true; U.stay(); } }, '모두 선택'),
    h('button', { class: 'btn sm ghost', disabled: n ? null : true, onclick: () => { const A = W.spArc = W.spArc || {}, inArc = U.st.pcspf === 'arc'; for (const k of keys()) { if (inArc) delete A[k]; else A[k] = 1; } EM.sel = {}; done(inArc ? `${n}장을 꺼냈습니다.` : `${n}장을 보관함으로 옮겼습니다.`); } }, U.st.pcspf === 'arc' ? '보관함에서 꺼내기' : '보관함으로'),
    h('button', { class: 'btn sm ghost', disabled: n >= 2 ? null : true, onclick: () => { const T = W.spStk = W.spStk || {}, id = 'st' + Date.now().toString(36); for (const k of keys()) T[k] = id; EM.sel = {}; done(`${n}장을 한 스택으로 묶었습니다.`); } }, '스택 만들기'),
    h('button', { class: 'btn sm ghost', disabled: n ? null : true, onclick: () => { const T = W.spStk || {}; for (const k of keys()) delete T[k]; EM.sel = {}; done('스택을 풀었습니다.'); } }, '스택 풀기'),
    h('button', { class: 'btn sm ghost', disabled: n ? null : true, onclick: async () => imgAll(await pickFile()) }, '사진 올리기'),
    h('button', { class: 'btn sm ghost', disabled: n ? null : true, title: '복사해 둔 사진(카드 사진 편집의 \'사진 복사\') 또는 클립보드 이미지', onclick: async () => { const c = U._cardClip; if (c && c.url) { for (const k of keys()) Object.assign(spStore(s, k), { img: c.url, imgSrc: null, imgZ: c.z, imgX: c.ox, imgY: c.oy, imgCut: c.cut ? 1 : 0, imgA: 1 }); return done(`${n}장에 복사한 사진을 붙였습니다.`); } imgAll(U.pasteUrl ? await U.pasteUrl() : null); } }, '사진 붙여넣기'),
    h('button', { class: 'btn sm ghost', disabled: n ? null : true, onclick: () => { for (const k of keys()) { const c = spStore(s, k); delete c.img; delete c.imgX; delete c.imgY; delete c.imgZ; delete c.imgCut; delete c.imgS; } done(`${n}장을 기본 사진으로 되돌렸습니다.`); } }, '기본 사진으로'),
    h('button', { class: 'btn sm', onclick: () => { EM.on = false; EM.sel = {}; U.stay(); } }, '완료'));
}
U.cardView = function (i, opt) {
  const s = S(); if (!s || !s.p) return; opt = opt || {};
  const sp = !!opt.sp, L = sp ? specials(s) : C.cards(s); if (!L.length) return toast(sp ? '아직 특별 카드가 없습니다.' : '아직 발급된 카드가 없습니다.');
  if (typeof i === 'string') i = sp ? L.findIndex(x => spKey(x) === i) : L.findIndex(x => x.id === i);
  let k = i == null || i < 0 || i >= L.length ? L.length - 1 : i;
  const NL = Array.isArray(opt.list) && opt.list.length ? opt.list.slice() : null;
  const get = j => sp ? U.spData(s, j) : U.cardData(s, j);
  U.overlay(close => {
    const holder = h('div', { class: 'pcwrap' }), cap = h('div', { class: 'pccap mute' }), cnt = h('span', { class: 'pcn mute' });
    let draw = reveal => { const D = get(k); if (!D) return; const st = U.card3d(s, D, { ry: reveal ? 180 : 0 }); holder.querySelectorAll('.pkx,.pkrv,.pkskip').forEach(x => x.remove()); holder.replaceChildren(st);
      const T = D.sp ? D.sp.th : TIERS[tierOf(D.ovr, D.best)]; cap.textContent = D.sp ? `${D.sp.t} · ${D.clubName} · ${D.label}` : `${D.clubName} · ${D.label} ${typeL(D.type)} · ${T.l}`; cnt.textContent = NL ? `${Math.max(0, NL.indexOf(k)) + 1} / ${NL.length}` : `${k + 1} / ${L.length}`;
      if (reveal) packOpen(holder, s, D, st); };
    // v79.3: 이전·다음은 지금 보고 있는 분류·시즌·묶음 안에서만 (opt.list = 카드 번호 목록)
    const step = dir => { if (NL && NL.length) { const j = NL.indexOf(k); k = NL[((j < 0 ? 0 : j) + dir + NL.length) % NL.length]; } else k = (k + dir + L.length) % L.length; draw(); };
    const nav = h('div', { class: 'pcnav' }, h('button', { class: 'shnavb', 'aria-label': '이전 카드', onclick: () => step(-1) }, '‹'), cnt, h('button', { class: 'shnavb', 'aria-label': '다음 카드', onclick: () => step(1) }, '›'));
    setTimeout(() => draw(!!opt.reveal), 0);
    const st = () => holder.querySelector('.pcstage');
    const png = async side => { const D = get(k); if (!D) return; try { const u = await U.cardPng(s, D, side); const how = await dl(u, `${String(s.p.name || 'player').replace(/\s+/g, '_')}_${D.sp ? D.sp.en.replace(/[^A-Z]+/g, '') : D.clubName.replace(/\s+/g, '')}_${D.label.replace('/', '-')}${side === 'back' ? '_back' : ''}.png`); if (how === 'dl') toast('PNG로 저장했습니다.'); } catch (e) { console.error(e); toast('이 브라우저에서는 카드를 이미지로 만들 수 없습니다.'); } };
    const editPhoto = () => { if (sp) { const D = get(k); U.cardPhoto(D.card, () => draw()); } else U.cardPhoto(k, () => draw()); };
    // v79: 레전드 시즌 직접 고르기 (선수 카드) · 보관함 (특별 카드)
    const lgTxt = () => { const D = get(k); if (!D || D.sp) return ''; const c = D.card; return c.lg === 1 ? '레전드 시즌: 켜짐' : c.lg === 0 ? '레전드 시즌: 꺼짐' : `레전드 시즌: 자동 (${D.auto ? '켜짐' : '꺼짐'})`; };
    const lgBtn = sp ? null : h('button', { class: 'btn sm ghost', onclick: () => { const D = get(k); if (!D) return; const c = D.card; c.lg = c.lg == null ? (D.auto ? 0 : 1) : c.lg === (D.auto ? 0 : 1) ? (D.auto ? 1 : 0) : undefined; if (c.lg === undefined) delete c.lg; lgBtn.textContent = lgTxt(); U.save && U.save(); draw(); } }, '');
    const arcTxt = () => { const D = get(k); return D && D.key && ((s.wc.spArc || {})[D.key]) ? '보관함에서 꺼내기' : '보관함으로 옮기기'; };
    const arcBtn = sp ? h('button', { class: 'btn sm ghost', onclick: () => { const D = get(k); if (!D || !D.key) return; const A = s.wc.spArc = s.wc.spArc || {}; if (A[D.key]) delete A[D.key]; else A[D.key] = 1; arcBtn.textContent = arcTxt(); U.save && U.save(); toast(A[D.key] ? '보관함으로 옮겼습니다. 컬렉션의 \'보관함\'에서 볼 수 있습니다.' : '컬렉션으로 꺼냈습니다.'); opt.after && opt.after(); } }, '') : null;
    const draw0 = draw; draw = reveal => { draw0(reveal); if (lgBtn) lgBtn.textContent = lgTxt(); if (arcBtn) arcBtn.textContent = arcTxt(); };
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, sp ? '특별 카드' : '선수 카드'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, s.p.name)),
      h('div', { class: 'body pcbody' }, holder, cap, nav, h('div', { class: 'pcbtns' },
        h('button', { class: 'btn sm', onclick: () => st() && st()._flip() }, '뒤집기'),
        h('button', { class: 'btn sm ghost', onclick: () => st() && st()._spin() }, '돌리기'),
        h('button', { class: 'btn sm ghost', onclick: editPhoto }, '사진 편집'),
        h('button', { class: 'btn sm ghost', onclick: () => png('front') }, 'PNG (앞면)'),
        h('button', { class: 'btn sm ghost', onclick: () => png('back') }, 'PNG (뒷면)'),
        h('button', { class: 'btn sm ghost', onclick: () => draw(true) }, '카드팩 다시 뜯기'), lgBtn, arcBtn),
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
  root.append(h('div', { class: 'ehead', style: { margin: '18px 0 12px' } }, h('h1', null, '카드 컬렉션'), h('div', { class: 'mute' }, `${s.p.name} · 선수 카드 ${D.length}장 · 국가대표·특별 카드 ${SPD.length}장`)));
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
      edBar1(s, list), list.length ? h('div', { class: 'pcgrid' }, ...list.map(d => { const E1 = U.st.pcedit1; const el = mini(s, d, E1 && E1.on ? () => { E1.sel[d.i] = !E1.sel[d.i]; U.stay(); } : () => U.cardView(d.i, { list: list.map(z => z.i) })); if (E1 && E1.on) { el.classList.add('pcsel'); if (E1.sel[d.i]) el.classList.add('on'); } return el; })) : h('div', { class: 'empty' }, '카드가 없습니다.'))));
  const NTD = SPD.filter(d => d.sp.k === 'ntc'), SPX = SPD.filter(d => d.sp.k !== 'ntc'), v2 = U.st.pcspf = U.st.pcspf || 'all';
  const GRP = { all: null, win: ['league', 'cup', 'lcup', 'cont', 'nt'], aw: ['boot', 'assist', 'mvp', 'pfa', 'pfaY', 'young', 'tots', 'potm', 'gotm', 'fanv', 'ballon'], match: ['totw', 'motm', 'hat', 'debut'], mile: ['cent', 'fstar', 'eoae', 'globe', 'shape'], ntx: ['ntdeb', 'ntgoal', 'ntcap', 'rtg', 'nt'] };
  const ARC = s.wc.spArc || {}, nArc = SPX.filter(d => ARC[d.key]).length;
  // v79.3: 시즌별로 보기
  const SYS = [...new Set(SPX.map(d => d.label))].sort().reverse(), sy = U.st.pcsy && SYS.includes(U.st.pcsy) ? U.st.pcsy : '';
  const SPF = (v2 === 'arc' ? SPX.filter(d => ARC[d.key]) : SPX.filter(d => !ARC[d.key] && (!GRP[v2] || GRP[v2].includes(d.sp.k)))).filter(d => !sy || d.label === sy);
  // v79: 같은 종류·같은 시즌 카드(이주의 팀 등)는 한 묶음으로 — 누르면 펼친다 · v79.3: 직접 만든 스택(s.wc.spStk)도 한 묶음
  const STK = s.wc.spStk || {}, gk = d => STK[d.key] ? 'u:' + STK[d.key] : 'k:' + d.key, GR = new Map(); // v79.4: 종류·시즌 자동 묶음은 카드 합치기로 대체 — 직접 만든 스택만
  for (const d of SPF.slice().reverse()) { const k2 = gk(d); if (!GR.has(k2)) GR.set(k2, []); GR.get(k2).push(d); }
  const ex = U.st.pcexp || null, after = () => U.stay(), NLs = SPF.slice().reverse().map(z => z.i);
  // v79.3: 편집 모드 — 여러 장을 골라 보관함 이동 · 스택 만들기·풀기 · 사진 한 번에 바꾸기
  const EM = U.st.pcedit = U.st.pcedit || { on: false, sel: {} }, selN = () => Object.keys(EM.sel).filter(k3 => EM.sel[k3]).length;
  const pick = d => { EM.sel[d.key] = !EM.sel[d.key]; U.stay(); };
  const openOrPick = (d, L2) => EM.on ? (() => pick(d)) : (() => U.cardView(d.i, { sp: 1, after, list: L2 ? L2.map(z => z.i) : NLs }));
  const miniE = (d, L2) => { const el = mini(s, d, openOrPick(d, L2)); el.dataset.key = d.key; if (EM.on) { el.classList.add('pcsel'); if (EM.sel[d.key]) el.classList.add('on'); } return el; };
  const tiles = []; for (const [k2, L2] of GR) {
    if (L2.length === 1) { tiles.push(miniE(L2[0])); continue; }
    if (EM.on) { for (const d of L2) tiles.push(miniE(d, L2)); continue; }
    if (ex === k2) { tiles.push(h('div', { class: 'pcgrpx', 'data-stk': k2.startsWith('u:') ? k2.slice(2) : null }, h('div', { class: 'pcgrph' }, h('b', null, `${L2[0].sp.ko} · ${L2[0].label} · ${L2.length}장`), h('span', null,
        h('button', { class: 'btn sm ghost', onclick: () => { const A = s.wc.spArc = s.wc.spArc || {}; const on = v2 !== 'arc'; for (const d of L2) { if (on) A[d.key] = 1; else delete A[d.key]; } U.st.pcexp = null; U.save && U.save(); toast(on ? `${L2.length}장을 보관함으로 옮겼습니다.` : `${L2.length}장을 꺼냈습니다.`); U.stay(); } }, v2 === 'arc' ? '모두 꺼내기' : '묶음 보관'),
        h('button', { class: 'btn sm ghost', onclick: () => { U.st.pcexp = null; U.stay(); } }, '접기'))),
      h('div', { class: 'pcgrid' }, ...L2.map(d => miniE(d, L2))))); continue; }
    tiles.push(h('div', { class: 'pcstk', 'data-stk': k2.startsWith('u:') ? k2.slice(2) : null, title: `${L2.length}장 — 눌러서 펼치기 · 카드를 끌어다 놓으면 이 스택에 넣기` }, mini(s, L2[0], () => { U.st.pcexp = k2; U.stay(); }), h('span', { class: 'pcx' }, `×${L2.length}`)));
  }
  if (NTD.length) root.append(h('div', { class: 'sec' }, h('h3', null, '국가대표 카드', sub(`${NTD.length}장 · A매치를 뛴 시즌마다 한 장`)), h('div', { class: 'in' }, h('div', { class: 'pcgrid' }, ...NTD.slice().reverse().map(d => mini(s, d, () => U.cardView(d.i, { sp: 1, list: NTD.slice().reverse().map(z => z.i) })))))));
  root.append(h('div', { class: 'sec' }, h('h3', null, '특별 카드', sub(`${SPX.length}장 · 우승·수상·경기 활약·기록마다 · 종류마다 디자인이 다릅니다`)),
    h('div', { class: 'in' }, edBar(s, SPF, EM, selN),
      h('div', { class: 'pccolbar' }, h('select', { class: 'pcsysel', 'aria-label': '시즌', onchange: e => { U.st.pcsy = e.target.value; U.st.pcexp = null; U.stay(); } }, h('option', { value: '' }, '모든 시즌'), ...SYS.map(y => h('option', { value: y, selected: y === sy ? true : null }, y))),
      h('div', { class: 'seg' }, ...[['all', '전체'], ['win', '우승'], ['aw', '시즌·이달의 상'], ['match', '경기 활약'], ['mile', '기록·커리어'], ['ntx', '국가대표'], ['arc', `보관함${nArc ? ' ' + nArc : ''}`]].map(([k, l]) => h('button', { class: v2 === k ? 'on' : '', onclick: () => { U.st.pcspf = k; U.st.pcexp = null; U.stay(); } }, l)))),
      SPF.length ? stkDrag(s, h('div', { class: 'pcgrid pcdnd' }, ...tiles), EM)
      : h('div', { class: 'empty' }, v2 === 'arc' ? '보관한 카드가 없습니다. 카드를 열어 \'보관함으로 옮기기\'를 누르거나, 묶음을 펼쳐 \'묶음 보관\'을 누르세요.' : '아직 이 종류의 특별 카드가 없습니다.'),
      h('div', { class: 'mute', style: { fontSize: '11.5px', marginTop: '8px' } }, '우승 · 시즌·이달의 상 · 이주의 팀(리그 평점 7.8 이상) · 컵 경기 최우수(평점 7.6 이상) · 해트트릭 · 프로 데뷔골 · 센추리온(한 구단 100·200·300경기, 한 구단 100골, 통산 100골 단위·500경기) · 퓨처 스타(21세 이하 15경기·평점 7.0 이상 시즌) · 셰이프시프터(주 포지션 변경) · 한 시대의 끝(5시즌 이상 뛴 구단을 떠날 때) · 글로브트로터(3·5개국 리그) · A매치 데뷔·첫 골·50·100경기 · 영광의 길(국가대표 대회 4강 이상)'))));
  if (U.photoHistSec) { const ph = U.photoHistSec(s); if (ph) root.append(ph); }
  if (U.albumSec) root.append(U.albumSec(s));
  return root;
};
})(window);
