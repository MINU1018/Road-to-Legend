// 터치라인 커리어 UI — 편의 기능 (v51)
// · 프로필 사진: 직접 골라 올린다 (256px 정사각 JPEG, 이 저장 파일 안에만). 홈 카드·프로필·옆 메뉴·중계·2D 장면·스토리·시즌 결산에 표시
// · 알림 모아보기: 위쪽 종 아이콘 — 관계 변화·언론·팬 반응과 처리할 제안을 한곳에
// · 경기 전 브리핑: 다음 경기(10일 안) 상대의 흐름·순위·핵심 선수·라이벌·내 예상 역할·이번 시즌 맞대결
// · 내 하이라이트 모음 · 명장면: 이번 시즌 내 골·도움(·결정적 기회)을 이어서 재생, 저장한 장면은 스토리 탭에서
// · PC 단축키: Space 다음 경기 · ←/→ 달력 달 · Esc 닫기 · ? 도움말
(function (G) {
const C = G.TC, U = G.TCUI, h = U.h;
const S = () => U.S();
const toast = (t, ms) => U.toast && U.toast(t, ms);
const fmtD = d => C.fmtDateY ? C.fmtDateY(d) : String(d);

// ================= 프로필 사진 =================
let IMC = { src: null, img: null };
U.myPhoto = () => { const s = S(); return (s && s.p && s.p.photo) || null; };
U.myPhotoImg = () => { const p = U.myPhoto(); if (!p) return null; if (IMC.src !== p) { const im = new Image(); im.src = p; IMC = { src: p, img: im }; } return IMC.img; };
const initials = n => { n = String(n || '').trim(); if (!n) return '?'; if (/[가-힣]/.test(n[0])) return n.replace(/\s+/g, '').slice(0, 2); const w = n.split(/\s+/); return ((w[0] || '')[0] + (w.length > 1 ? w[w.length - 1][0] : '')).toUpperCase(); };
// sz: 지름(px) · o.edit: 누르면 사진 고르기 · o.only: 사진이 없으면 아무것도 그리지 않음
U.avatar = (sz, o) => {
  o = o || {}; const s = S(), p = U.myPhoto();
  if (!p && o.only) return null;
  const el = h('span', { class: 'avt' + (p ? '' : ' none') + (o.edit ? ' edit' : '') + (o.cls ? ' ' + o.cls : ''), style: { width: sz + 'px', height: sz + 'px', fontSize: Math.max(10, Math.round(sz * (o.edit && !p ? .5 : .36))) + 'px' },
    title: o.edit ? (p ? '프로필 사진 바꾸기' : '프로필 사진 올리기') : null, role: o.edit ? 'button' : null, tabindex: o.edit ? '0' : null,
    onclick: o.edit ? e => { e.stopPropagation(); U.photoMenu(); } : (o.onclick || null) },
  p ? h('img', { src: p, alt: '' }) : (o.edit ? '+' : initials(s && s.p && s.p.name)));
  return el;
};
// 사진 고르기 → 자르기 → 저장
function pickFile() {
  return new Promise(res => {
    const inp = h('input', { type: 'file', accept: 'image/*', style: { position: 'fixed', left: '-9999px' } });
    inp.addEventListener('change', () => {
      const f = inp.files && inp.files[0]; inp.remove();
      if (!f) return res(null);
      if (!/^image\//.test(f.type)) { toast('이미지 파일만 올릴 수 있습니다.'); return res(null); }
      if (f.size > 20e6) { toast('20MB 이하 사진만 올릴 수 있습니다.'); return res(null); }
      const rd = new FileReader();
      rd.onload = () => { const im = new Image(); im.onload = () => res(im); im.onerror = () => { toast('이미지를 읽지 못했습니다.'); res(null); }; im.src = rd.result; };
      rd.onerror = () => { toast('파일을 읽지 못했습니다.'); res(null); };
      rd.readAsDataURL(f);
    });
    document.body.append(inp); inp.click();
  });
}
// 정사각 자르기: 끌어서 위치, 슬라이더로 확대
function cropper(im) {
  return U.overlay(close => {
    const V = 260, cv = h('canvas', { class: 'avcrop', width: V * 2, height: V * 2, style: { width: V + 'px', height: V + 'px' } }), x = cv.getContext('2d');
    const base = Math.max(V / im.naturalWidth, V / im.naturalHeight);
    let z = 1, ox = 0, oy = 0;
    const lim = () => { const w = im.naturalWidth * base * z, hh = im.naturalHeight * base * z; ox = Math.max(-(w - V) / 2, Math.min((w - V) / 2, ox)); oy = Math.max(-(hh - V) / 2, Math.min((hh - V) / 2, oy)); };
    const draw = () => { lim(); const k = 2, w = im.naturalWidth * base * z, hh = im.naturalHeight * base * z; x.setTransform(k, 0, 0, k, 0, 0); x.clearRect(0, 0, V, V); x.drawImage(im, (V - w) / 2 + ox, (V - hh) / 2 + oy, w, hh);
      x.fillStyle = 'rgba(8,10,14,.55)'; x.beginPath(); x.rect(0, 0, V, V); x.arc(V / 2, V / 2, V / 2 - 2, 0, 7, true); x.fill('evenodd'); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.5; x.beginPath(); x.arc(V / 2, V / 2, V / 2 - 2, 0, 7); x.stroke(); };
    let dr = null;
    cv.addEventListener('pointerdown', e => { dr = { x: e.clientX, y: e.clientY, ox, oy }; try { cv.setPointerCapture(e.pointerId); } catch (er) { } });
    cv.addEventListener('pointermove', e => { if (!dr) return; ox = dr.ox + e.clientX - dr.x; oy = dr.oy + e.clientY - dr.y; draw(); });
    const end = () => { dr = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', e => { e.preventDefault(); z = Math.max(1, Math.min(4, z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); rng.value = z; draw(); }, { passive: false });
    const rng = h('input', { type: 'range', min: '1', max: '4', step: '0.01', value: '1', class: 'avzoom', oninput: e => { z = +e.target.value; draw(); } });
    const ok = () => {
      const N = 256, out = h('canvas', { width: N, height: N }), o2 = out.getContext('2d'), k = N / V, w = im.naturalWidth * base * z, hh = im.naturalHeight * base * z;
      o2.fillStyle = '#1b2230'; o2.fillRect(0, 0, N, N); o2.imageSmoothingQuality = 'high';
      o2.drawImage(im, ((V - w) / 2 + ox) * k, ((V - hh) / 2 + oy) * k, w * k, hh * k);
      let url = ''; try { url = out.toDataURL('image/jpeg', .86); } catch (e) { toast('이 사진은 쓸 수 없습니다.'); return close(null); }
      close(url);
    };
    setTimeout(draw, 0);
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '프로필 사진'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, '위치와 크기 맞추기')),
      h('div', { class: 'body', style: { display: 'grid', gap: '12px', justifyItems: 'center' } }, cv,
        h('label', { class: 'avzl' }, h('span', { class: 'mute' }, '확대'), rng),
        h('div', { class: 'mute', style: { fontSize: '12px', textAlign: 'center' } }, '사진을 끌어 얼굴을 원 안에 맞추세요. 이 기기의 저장 파일에만 담깁니다.'),
        h('div', { style: { display: 'flex', gap: '8px' } }, h('button', { class: 'btn sm', onclick: ok }, '이 사진 쓰기'), h('button', { class: 'btn ghost sm', onclick: () => close(null) }, '취소')))];
  }, { cls: 'avbox' });
}
U.pickPhoto = async () => {
  const im = await pickFile(); if (!im) return false;
  const url = await cropper(im); if (!url) return false;
  const s = S(); if (!s || !s.p) return false;
  s.p.photo = url; U.save && U.save(); toast('프로필 사진을 바꿨습니다.'); U.stay && U.stay(); return true;
};
U.photoMenu = () => {
  const p = U.myPhoto();
  if (!p) return U.pickPhoto();
  U.overlay(close => [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '프로필 사진')),
    h('div', { class: 'body', style: { display: 'grid', gap: '12px', justifyItems: 'center' } }, U.avatar(132),
      h('div', { class: 'mute', style: { fontSize: '12px', textAlign: 'center', lineHeight: 1.5 } }, '홈 카드 · 프로필 · 옆 메뉴 · 경기 중계 · 2D 장면(내 선수 원) · 스토리 · 시즌 결산에 보입니다.'),
      h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' } },
        h('button', { class: 'btn sm', onclick: () => { close(); setTimeout(() => U.pickPhoto(), 60); } }, '다른 사진 올리기'),
        h('button', { class: 'btn ghost sm', onclick: () => { const s = S(); if (s && s.p) { delete s.p.photo; U.save && U.save(); } close(); toast('프로필 사진을 지웠습니다.'); U.stay && U.stay(); } }, '사진 지우기'),
        h('button', { class: 'btn ghost sm', onclick: () => close() }, '닫기')))], { cls: 'avbox', clickClose: true });
};
// 옆 메뉴 맨 위: 내 선수 (사진·이름·OVR)
U.sideMe = () => {
  const s = S(); if (!s || !s.wc || !s.p) return null;
  return h('button', { class: 'sme', onclick: () => { U.st.wcpt = 'pf'; U.setTab('profile'); } }, U.avatar(36),
    h('span', { class: 'smet' }, h('b', null, s.p.name), h('small', { class: 'mute' }, `${s.p.pos} · ${s.p.age}세 · OVR ${C.ovrOf(s.p)}`)));
};

// ================= 알림 모아보기 =================
function bellItems(s) {
  const out = [], w = s.wc;
  for (const x of w.log || []) out.push({ n: x.n || 0, d: x.d, t: x.t, k: '관계', s: x.s, go: () => U.setTab('rel') });
  for (const x of w.feed || []) out.push({ n: x.n || 0, d: x.d, t: x.t, k: x.k === 'fan' ? '팬' : '언론', s: x.s, big: x.big, sub: x.src, go: () => { U.st.wcpt = 'story'; U.setTab('profile'); } });
  out.sort((a, b) => (b.d || 0) - (a.d || 0) || b.n - a.n);
  return out.slice(0, 40);
}
function bellTodo(s) {
  const t = [], L = s.wc.life || {};
  const sp = (L.spOff || []).length; if (sp) t.push([`스폰서 제안 ${sp}건`, '에이전트 탭에서 답하기', () => { U.st.wcpt = 'agent'; U.setTab('profile'); }]);
  const it = (L.int || []).length; if (it) t.push([`관심 보이는 구단 ${it}곳`, '에이전트 탭', () => { U.st.wcpt = 'agent'; U.setTab('profile'); }]);
  const of = (s.offers || []).length; if (of && s.phase === 'window') t.push([`이적 제안 ${of}건`, '홈에서 결정', () => U.setTab('career')]);
  if (s.ss && s.ss.inj > 0) t.push(['부상 중', `복귀까지 약 ${s.ss.inj}일`, () => { U.st.wcpm = 'inj'; U.st.wcpt = 'pf'; U.setTab('profile'); }]);
  if (s.ss && s.ss.susp > 0) t.push(['출장 정지', `${s.ss.susp}경기 남음`, null]);
  return t;
}
U.bellCount = () => { const s = S(); if (!s || !s.wc) return 0; const seen = s.wc.nSeen || 0; return bellItems(s).filter(x => x.n > seen).length; };
U.bellBtn = () => {
  const s = S(); if (!s || !s.wc) return null;
  const n = U.bellCount(), todo = bellTodo(s).length;
  return h('button', { class: 'gear bell' + (n ? ' has' : ''), title: '알림', 'aria-label': `알림${n ? ` ${n}개 새로 옴` : ''}`, onclick: e => U.openBell(e.currentTarget) },
    U.svg('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>'),
    n || todo ? h('i', { class: 'bdot' }, n ? (n > 9 ? '9+' : String(n)) : '!') : null);
};
U.openBell = btn => {
  const old = document.querySelector('.bellpop'); if (old) { old.remove(); return; }
  const s = S(); if (!s || !s.wc) return;
  const seen = s.wc.nSeen || 0, items = bellItems(s), todo = bellTodo(s);
  const go = f => { pop.remove(); if (f) f(); };
  const pop = h('div', { class: 'bellpop', role: 'dialog', 'aria-label': '알림' },
    h('div', { class: 'bph' }, h('b', null, '알림'), h('button', { class: 'btn ghost sm', onclick: () => go(null) }, '닫기')),
    todo.length ? h('div', { class: 'bptodo' }, ...todo.map(([t, sub, f]) => h('button', { class: 'bpt', onclick: f ? () => go(f) : null, disabled: f ? null : true }, h('b', null, t), h('small', { class: 'mute' }, sub)))) : null,
    items.length ? h('div', { class: 'bplist' }, ...items.map(x => h('button', { class: 'bpi' + (x.n > seen ? ' new' : '') + (x.s > 0 ? ' pos' : x.s < 0 ? ' neg' : ''), onclick: () => go(x.go) },
      h('span', { class: 'bpk' }, x.k), h('span', { class: 'bpx' }, h('span', null, x.t), h('small', { class: 'mute' }, `${x.sub ? x.sub + ' · ' : ''}${x.d ? fmtD(x.d) : ''}`))))) : h('div', { class: 'empty', style: { padding: '18px' } }, '아직 알림이 없습니다.'));
  document.body.append(pop);
  const r = btn.getBoundingClientRect(), W = pop.offsetWidth; pop.style.top = (r.bottom + 8) + 'px'; pop.style.left = Math.max(8, Math.min(r.right + 6 - W, innerWidth - W - 8)) + 'px';
  s.wc.nSeen = s.wc.nN || 0; U.save && U.save();
  const dot = btn.querySelector('.bdot'); if (dot && !todo.length) dot.remove(); else if (dot) dot.textContent = '!';
  btn.classList.remove('has');
  const off = e => { if (!pop.contains(e.target) && !btn.contains(e.target)) { pop.remove(); document.removeEventListener('pointerdown', off, true); } };
  setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
  const esc = e => { if (e.key === 'Escape' && pop.isConnected) { e.stopPropagation(); pop.remove(); document.removeEventListener('keydown', esc, true); } };
  document.addEventListener('keydown', esc, true);
};

// ================= 경기 전 브리핑 =================
const KN = ss => ({ L: '리그', C: ss.cupName || '컵', LC: ss.lcupName || '리그컵', E: '대륙 대회', N: 'A매치', Y: '유스' });
U.wcBrief = function (s) {
  if (!s || !s.wc || !s.ss || !s.w.cal || !(s.phase === 'h1' || s.phase === 'h2')) return null;
  const w = s.w, today = w.cal.d, ss = s.ss;
  const f0 = C.userFixtures(s).filter(x => !x.done && x.d >= today && x.k !== 'Y')[0];
  if (!f0 || f0.d - today > 10) return null;
  const f = Object.assign({}, f0);
  // 대륙 대회 등 상대가 일정에 안 적힌 경기: 구단 일정에서 그날 상대를 찾는다
  if (!f.opp && !f.nat && U.clubFx) { try { const it = (U.clubFx(s, ss.club, 'live') || []).find(x => x.d === f.d && (x.a === ss.club || x.b === ss.club)); if (it) { f.opp = it.a === ss.club ? it.b : it.a; f.home = it.a === ss.club; if (it.stage) f.stage = it.stage; } } catch (e) { console.error(e); } }
  const dd = f.d - today, dTxt = dd <= 0 ? '오늘' : dd === 1 ? '내일' : `D-${dd}`;
  const comp = f.k === 'E' && f.comp && C.COMPS[f.comp] ? C.COMPS[f.comp].short : KN(ss)[f.k] || f.k;
  const rows = [];
  const kv = (l, v) => v ? h('div', { class: 'kvrow' }, h('span', { class: 'mute' }, l), v) : null;
  let oppEl;
  if (f.nat) {
    oppEl = h('span', { class: 'cc lnk', onclick: () => U.openNat(f.opp) }, U.flag ? U.flag(f.opp, 20) : null, h('b', null, C.natName(f.opp)));
  } else if (!f.opp || !w.clubs[f.opp]) {
    oppEl = h('span', { class: 'mute' }, '상대 미정');
  } else {
    const oc = w.clubs[f.opp];
    oppEl = h('span', { class: 'cc lnk', onclick: () => U.openClub(oc.id) }, U.crest ? U.crest(oc, 22) : null, h('b', null, oc.name));
    // 최근 흐름 (최근 5경기)
    let fx = null; try { fx = U.clubFx ? (U.clubFx(s, oc.id, 'live') || []).filter(x => !x.pend) : null; } catch (e) { fx = null; }
    if (fx && fx.length) { const l5 = fx.slice(-5), c = { W: 0, D: 0, L: 0 }; l5.forEach(x => c[x.res]++);
      rows.push(kv('최근 흐름', h('span', { class: 'bfform' }, ...l5.map(x => h('i', { class: 'f' + x.res, title: `${fmtD(x.d)} ${x.gf}-${x.gag}` }, { W: '승', D: '무', L: '패' }[x.res])), h('small', { class: 'mute' }, ` ${c.W}승 ${c.D}무 ${c.L}패`)))); }
    // 리그 순위
    let L = null; try { L = oc.lg && C.liveLeague ? C.liveLeague(s, oc.lg) : null; } catch (e) { L = null; }
    if (L && L.t) { const i = L.t.findIndex(r => r[0] === oc.id), mi = L.t.findIndex(r => r[0] === ss.club);
      if (i >= 0) rows.push(kv('리그 순위', h('span', null, h('b', null, `${i + 1}위`), h('small', { class: 'mute' }, ` / ${L.t.length} · 승점 ${L.t[i][7]}${mi >= 0 ? ` (우리 ${mi + 1}위 · ${L.t[mi][7]})` : ''}`))));
      // 경계 대상: 그 팀 리그 최다 득점 (없으면 평점이 가장 높은 선수)
      try { const LS = w.cal.lg[oc.lg], agg = LS && (w.cal.h[LS.k] || {}).agg; let best = null;
        if (agg) for (const pid in agg) { const a = agg[pid]; if (pid === 'ME' || C.cidOf(w, a[0]) !== oc.id || !a[1]) continue; const sc = (a[4] || 0) * 10 + (a[5] || 0) * 4 + (a[8] || 0) / 10 / a[1]; if (!best || sc > best.sc) best = { pid, sc, g: a[4] || 0, as: a[5] || 0, apps: a[1], r: (a[8] || 0) / 10 / a[1] }; }
        if (best) { const nm = C.MD.nameOf(best.pid), real = best.pid[0] !== '~'; rows.push(kv('경계 대상', h('span', null, h('b', { class: real ? 'lnk' : '', onclick: real ? () => U.openPlayer(best.pid) : null }, nm), h('small', { class: 'mute' }, ` 리그 ${best.apps}경기 ${best.g}골 ${best.as}도움${best.r > 3 ? ` · 평점 ${best.r.toFixed(2)}` : ''}`)))); }
      } catch (e) { console.error(e); } }
    // 라이벌
    if (s.wc.rv && C.WCS && C.WCS.rvNow) { let n = null; try { n = C.WCS.rvNow(s); } catch (e) { n = null; }
      if (n && n.c && n.c.id === oc.id) rows.push(kv('라이벌', h('span', { class: 'bfrv' }, h('b', { class: s.wc.rv.id ? 'lnk' : '', onclick: s.wc.rv.id ? () => U.openPlayer(s.wc.rv.id) : null }, s.wc.rv.n), h('small', null, ` 이 팀 소속${n.live && n.live.apps ? ` · ${n.live.g}골 ${n.live.a}도움` : ''}${s.wc.rv.h2h ? ` · 맞대결 ${s.wc.rv.h2h.w}승 ${s.wc.rv.h2h.d}무 ${s.wc.rv.h2h.l}패` : ''}`)))); }
    // 이번 시즌 맞대결
    const prev = ss.matches.filter(m => m.played && m.opp === oc.id);
    if (prev.length) rows.push(kv('이번 시즌', h('span', null, ...prev.slice(-2).map((m, i) => h('span', null, i ? ' · ' : '', h('b', null, `${m.gf}-${m.ga}`), h('small', { class: 'mute' }, ` ${m.gf > m.ga ? '승' : m.gf < m.ga ? '패' : '무'}${m.rating ? ` · 내 평점 ${(+m.rating).toFixed(1)}` : m.played && !m.st ? ' · 결장' : ''}`))))));
  }
  // 내 예상 역할
  const sel = (s.wc.sel || []).slice(-5), st5 = sel.filter(x => x === 'S').length;
  const out = ss.inj > 0 ? '부상으로 결장 예정' : ss.susp > 0 && f.k !== 'N' ? '출장 정지로 결장' : null;
  rows.push(kv('내 역할', h('span', { style: { display: 'inline-flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' } }, out ? h('b', { class: 'dn' }, out) : null, !out && U.ROLECHIP && ss.role ? U.ROLECHIP(ss.role) : null, !out && sel.length ? h('small', { class: 'mute' }, `최근 ${sel.length}경기 선발 ${st5}회`) : null)));
  return h('div', { class: 'panel brief' },
    h('div', { class: 'ph', style: { padding: '12px 16px' } }, h('b', null, '경기 전 브리핑'), h('span', { class: 'chip' + (dd <= 1 ? ' gold' : '') }, dTxt)),
    h('div', { style: { display: 'grid', gap: '8px', padding: '0 16px 14px' } },
      h('div', { class: 'bfh' }, h('span', { class: 'chip' }, comp), h('span', { class: 'mute' }, `${fmtD(f.d)} · ${f.nat ? (f.stage || '대표팀') : [f.k === 'E' || f.k === 'C' || f.k === 'LC' ? f.stage : '', f.home == null ? '' : f.home ? '홈' : '원정'].filter(Boolean).join(' · ')}`), oppEl),
      ...rows.filter(Boolean)));
};

// ================= 내 하이라이트 모음 =================
// 이번 시즌(또는 지정 시즌) 내 장면을 모아 팝업에서 이어서 재생
U.wcReel = function (o) {
  o = o || {}; const s = S(); if (!s || !s.ss || !U.wcMyScenes) return;
  const ms = s.ss.matches.filter(m => m.played && m.comp !== 'youth' && m.comp !== 'ntY' && m.st && (o.chances ? (m.st.apps || m.min || m.rating) : (m.st.goals || m.st.assists)));
  if (!ms.length) { toast(o.chances ? '이번 시즌 출전 기록이 아직 없습니다.' : '이번 시즌 골·도움이 아직 없습니다.'); return; }
  toast('장면을 모으는 중…', 1200);
  setTimeout(() => {
    const cache = {}, list = [];
    for (const m of ms) { try { list.push(...U.wcMyScenes(m, { chances: !!o.chances, cache })); } catch (e) { console.error(e); } }
    if (!list.length) { toast('다시 볼 수 있는 장면이 없습니다.'); return; }
    U.scenePopup({ list, start: 0, auto: true, nameOf: id => C.MD && C.MD.nameOf ? C.MD.nameOf(id, s) : String(id) });
  }, 40);
};
U.wcReelBar = function (compact) {
  const s = S(); if (!s || !s.wc || !s.ss) return null;
  const pl = s.ss.matches.filter(m => m.played && m.st && m.comp !== 'youth' && m.comp !== 'ntY');
  const g = pl.reduce((a, m) => a + (m.st.goals || 0), 0), a = pl.reduce((x, m) => x + (m.st.assists || 0), 0);
  return h('div', { class: 'reelbar' + (compact ? ' sm' : '') },
    h('div', null, h('b', null, `${s.ss.label || ''} 시즌 내 하이라이트`), h('small', { class: 'mute' }, ` 골 ${g} · 도움 ${a}`)),
    h('div', { style: { display: 'flex', gap: '6px', flexWrap: 'wrap' } },
      h('button', { class: 'btn sm', disabled: g + a ? null : true, onclick: () => U.wcReel({}) }, '▶ 골·도움 모아 보기'),
      h('button', { class: 'btn ghost sm', disabled: pl.length ? null : true, onclick: () => U.wcReel({ chances: true }) }, '결정적 기회 포함')));
};

// ================= 명장면 (스토리 탭) =================
U.wcFavSec = function (s) {
  const F = (s.wc && s.wc.fav) || [];
  const nameOf = id => C.MD && C.MD.nameOf ? C.MD.nameOf(id, s) : String(id);
  const play = i => U.scenePopup({ list: F.map(x => ({ teams: x.teams, key: x.key, title: x.title, sub: x.sub, ev: x.ev, names: x.names })), start: i, nameOf, onClose: () => U.stay && U.stay() });
  const body = F.length ? h('div', { class: 'favl' }, ...F.map((x, i) => h('div', { class: 'favr' },
    h('button', { class: 'rpbtn', title: '다시 보기', onclick: () => play(i) }, '▶'),
    h('div', { class: 'favt', onclick: () => play(i) }, h('b', null, x.sub || ''), h('small', { class: 'mute' }, `${x.title || ''}${x.age ? ` · ${x.age}세` : ''}`)),
    h('button', { class: 'btn ghost sm', title: '목록에서 빼기', onclick: () => { F.splice(i, 1); U.save && U.save(); U.stay && U.stay(); } }, '빼기'))))
    : h('div', { class: 'empty' }, '장면 다시보기 팝업에서 ☆ 명장면 저장을 누르면 여기에 모입니다.');
  return h('div', { class: 'sec' }, h('h3', null, '명장면', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, F.length ? ` ${F.length}/30` : '')),
    h('div', { class: 'in', style: { display: 'grid', gap: '10px' } }, U.wcReelBar(true), F.length > 1 ? h('button', { class: 'btn ghost sm', style: { justifySelf: 'start' }, onclick: () => U.scenePopup({ list: F.map(x => ({ teams: x.teams, key: x.key, title: x.title, sub: x.sub, ev: x.ev, names: x.names })), start: 0, auto: true, nameOf }) }, '▶ 명장면 이어 보기') : null, body));
};

// ================= PC 단축키 =================
const KEYS = [['Space', '다음 경기 진행 (중계 중에는 재생·일시정지, 장면 팝업에서는 다시 보기)'], ['← / →', '달력 이전·다음 달 (장면 팝업에서는 이전·다음 장면)'], ['Esc', '팝업·알림 닫기'], ['?', '이 도움말']];
U.keyHelp = () => U.overlay(close => [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '도움말'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, 'PC 단축키')),
  h('div', { class: 'body' }, h('div', { class: 'keyh' }, ...KEYS.map(([k, t]) => h('div', { class: 'kvrow' }, h('kbd', null, k), h('span', null, t)))),
    h('div', { class: 'mute', style: { fontSize: '12px', marginTop: '10px' } }, '글자를 입력하는 칸에서는 단축키가 동작하지 않습니다.'),
    h('div', { style: { marginTop: '12px' } }, h('button', { class: 'btn ghost sm', onclick: () => close() }, '닫기')))], { clickClose: true });
U.KEYS = KEYS;
const visible = el => !!el && el.isConnected && !el.disabled && el.offsetParent !== null;
document.addEventListener('keydown', e => {
  if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
  const t = e.target; if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
  const ovs = document.querySelectorAll('.ov'), top = ovs[ovs.length - 1];
  if (e.key === '?' || (e.key === '/' && e.shiftKey)) { if (!top || !top.querySelector('.keyh')) { e.preventDefault(); U.keyHelp(); } return; }
  if (top) {
    // 중계 화면: Space = 재생·일시정지
    if (e.key === ' ' && top.querySelector('.lvgo') && t.tagName !== 'BUTTON') { const b = [...top.querySelectorAll('.btn')].find(x => /^(일시정지|재생)$/.test(x.textContent.trim())); if (visible(b)) { e.preventDefault(); b.click(); } }
    return;
  }
  if (e.key === ' ' && t.tagName !== 'BUTTON' && t.tagName !== 'A') {
    const b = document.querySelector('#runBtn > .btn:not(.ghost)') || document.querySelector('.top .contb');
    if (visible(b)) { e.preventDefault(); b.click(); }
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const hd = document.querySelector('#calWrap .calhd') || document.querySelector('.calhd'); if (!hd) return;
    const b = [...hd.querySelectorAll(':scope > button')].find(x => x.textContent.trim() === (e.key === 'ArrowLeft' ? '◂' : '▸'));
    if (visible(b)) { e.preventDefault(); b.click(); }
  }
});
})(window);
