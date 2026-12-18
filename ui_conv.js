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
      x.fillStyle = 'rgba(8,10,14,.55)'; x.beginPath(); x.rect(0, 0, V, V); x.moveTo(V - 2, V / 2); x.arc(V / 2, V / 2, V / 2 - 2, 0, Math.PI * 2); x.fill('evenodd'); x.strokeStyle = 'rgba(255,255,255,.7)'; x.lineWidth = 1.5; x.beginPath(); x.arc(V / 2, V / 2, V / 2 - 2, 0, Math.PI * 2); x.stroke(); }; // v58: 원 둘레가 잘려 쐐기 모양으로 보이던 문제 (반시계 방향 7라디안)
    let dr = null;
    cv.addEventListener('pointerdown', e => { dr = { x: e.clientX, y: e.clientY, ox, oy }; try { cv.setPointerCapture(e.pointerId); } catch (er) { } });
    cv.addEventListener('pointermove', e => { if (!dr) return; ox = dr.ox + e.clientX - dr.x; oy = dr.oy + e.clientY - dr.y; draw(); });
    const end = () => { dr = null; }; cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    cv.addEventListener('wheel', e => { e.preventDefault(); z = Math.max(1, Math.min(4, z * (e.deltaY < 0 ? 1.08 : 1 / 1.08))); rng.value = z; draw(); }, { passive: false });
    const rng = h('input', { type: 'range', min: '1', max: '4', step: '0.01', value: '1', class: 'avzoom', oninput: e => { z = +e.target.value; draw(); } });
    const ok = () => {
      const N = 512, out = h('canvas', { width: N, height: N }), o2 = out.getContext('2d'), k = N / V, w = im.naturalWidth * base * z, hh = im.naturalHeight * base * z;
      o2.fillStyle = '#1b2230'; o2.fillRect(0, 0, N, N); o2.imageSmoothingQuality = 'high';
      o2.drawImage(im, ((V - w) / 2 + ox) * k, ((V - hh) / 2 + oy) * k, w * k, hh * k);
      let url = ''; try { url = out.toDataURL('image/jpeg', .88); } catch (e) { toast('이 사진은 쓸 수 없습니다.'); return close(null); }
      // v58: 원본도 (긴 변 1400px까지) 보관 → 선수 카드 사진을 고화질로
      try { const M = 1400, sc = Math.min(1, M / Math.max(im.naturalWidth, im.naturalHeight)), oc = h('canvas', { width: Math.round(im.naturalWidth * sc), height: Math.round(im.naturalHeight * sc) }), x3 = oc.getContext('2d'); x3.imageSmoothingQuality = 'high'; x3.drawImage(im, 0, 0, oc.width, oc.height); U._lastSrc = enc(oc, .9); } catch (e) { U._lastSrc = null; }
      close(url);
    };
    setTimeout(draw, 0);
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '프로필 사진'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, '위치와 크기 맞추기')),
      h('div', { class: 'body', style: { display: 'grid', gap: '12px', justifyItems: 'center' } }, cv,
        h('label', { class: 'avzl' }, h('span', { class: 'mute' }, '확대'), rng),
        h('div', { class: 'mute', style: { fontSize: '12px', textAlign: 'center' } }, '사진을 끌어 얼굴을 원 안에 맞추세요. 저장 파일에 담기고, 클라우드에 로그인돼 있으면 원본도 계정에 보관됩니다.'),
        h('div', { style: { display: 'flex', gap: '8px' } }, h('button', { class: 'btn sm', onclick: ok }, '이 사진 쓰기'), h('button', { class: 'btn ghost sm', onclick: () => close(null) }, '취소')))];
  }, { cls: 'avbox' });
}
U._cropTest = im => cropper(im); // 테스트용
// v73: 투명 배경(PNG·WebP) 사진은 투명도를 지켜 저장한다 — JPEG로 바꾸면 투명한 곳이 검게 채워져 카드에 네모가 보였다
const hasAlpha = cv => { try { const d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data; for (let i = 3; i < d.length; i += 4 * 61) if (d[i] < 250) return true; } catch (e) { /* */ } return false; };
const enc = (cv, q) => { if (hasAlpha(cv)) { let u = ''; try { u = cv.toDataURL('image/webp', .9); } catch (e) { /* */ } return /^data:image\/webp/.test(u) ? u : cv.toDataURL('image/png'); } return cv.toDataURL('image/jpeg', q || .88); };
U.encImg = enc; U.hasAlpha = hasAlpha;
U.pickImage = () => pickFile(); U.cropImage = im => cropper(im); // v65: AI 사진(ui_ai.js)에서 씀
U.pickPhoto = async () => {
  const im = await pickFile(); if (!im) return false;
  const url = await cropper(im); if (!url) return false;
  const r = await U.setPhoto(url); if (U.ai) await U.ai.noteUpload(S()); return r; // v65: 직접 올린 사진은 AI 사진의 기준 얼굴
};
// v79: 붙여넣기 — 복사한 이미지를 그대로 (투명 배경 PNG·WebP도 투명도 유지). 버튼은 클립보드 읽기, Ctrl/⌘+V는 어디서든
const blobUrl = b => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(b); });
U.pasteUrl = async () => {
  try { if (navigator.clipboard && navigator.clipboard.read) { const items = await navigator.clipboard.read(); for (const it of items) { const t = it.types.find(x => /^image\//.test(x)); if (t) return await blobUrl(await it.getType(t)); } toast('클립보드에 이미지가 없습니다. 이미지를 복사한 뒤 다시 누르세요.'); return null; } } catch (e) { /* 권한 거부 등 */ }
  toast('이 브라우저에서는 버튼으로 붙여넣을 수 없습니다. 화면에서 Ctrl+V(⌘V)를 누르세요.', 3600); return null;
};
U.pasteFromEvent = async e => { const it = [...((e.clipboardData && e.clipboardData.items) || [])].find(x => x.kind === 'file' && /^image\//.test(x.type)); if (!it) return null; const f = it.getAsFile(); return f ? blobUrl(f) : null; };
const urlImg = u => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = u; });
U.pastePhoto = async u => { u = u || await U.pasteUrl(); if (!u) return false; const im = await urlImg(u); if (!im) { toast('이미지를 읽지 못했습니다.'); return false; } const url = await cropper(im); if (!url) return false; const r = await U.setPhoto(url); if (U.ai) await U.ai.noteUpload(S()); return r; };
document.addEventListener('paste', async e => {
  const t = e.target, typing = t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable); if (typing || document.querySelector('.pcedcv, .avcrop')) return;
  const s = S(); if (!s || !s.p || s.viewOnly) return; const u = await U.pasteFromEvent(e); if (!u) return; e.preventDefault(); U.pastePhoto(u);
});
U.setPhoto = async url => { const s = S(); if (!s || !s.p || !url) return false;
  seedHist(s); s.p.photo = url; if (U._lastSrc) { s.p.photoSrc = U._lastSrc; U._lastSrc = null; } await addHist(s, url); U.save && U.save(); toast('프로필 사진을 바꿨습니다.'); U.stay && U.stay(); return true; };
// ---------- v54 사진 기록: 바꿀 때마다 작은 사본(게임 날짜·나이·소속)을 저장 파일에, 로그인돼 있으면 원본을 클라우드에 ----------
const scaleTo = (url, M, q) => new Promise((res, rej) => { const im = new Image(); im.onload = () => { const k = Math.min(1, M / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); res(enc(c, q || .86)); }; im.onerror = rej; im.src = url; });
const thumb = (url, N) => new Promise(res => { const im = new Image(); im.onload = () => { const c = document.createElement('canvas'); c.width = c.height = N || 112; const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); try { res(c.toDataURL('image/jpeg', .82)); } catch (e) { res(null); } }; im.onerror = () => res(null); im.src = url; });
const cloudOk = () => !!(U.cloud && U.cloud.on && U.cloud.on() && U.cloud.logged && U.cloud.logged());
function histOf(s) { return s.p.photoHist || (s.p.photoHist = []); }
function seedHist(s) { if (s.p.photo && !histOf(s).length) histOf(s).push({ id: s.p.photoId = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), d: s.w.cal ? s.w.cal.d : null, y: s.w.year, age: s.p.age, club: s.car && s.car.club, ts: Date.now(), th: null, seed: 1, full: s.p.photo }); }
async function addHist(s, url) {
  const H = histOf(s), e = { id: 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), d: s.w.cal ? s.w.cal.d : null, y: s.w.year, age: s.p.age, club: s.car && s.car.club, ts: Date.now(), th: await thumb(url) };
  // v61: 선수 카드용 중간 해상도(긴 변 900px) 원본도 보관 — 112px 썸네일로 카드를 만들면 흐렸다. 용량 때문에 최근 12장까지만
  try { if (s.p.photoSrc) e.md = await scaleTo(s.p.photoSrc, 900, .86); } catch (er) { /* */ }
  e.cr = url; // v63: 프로필용 원형 자른 사진(512px)도 최근 12장 — 클라우드 없이도 예전 사진으로 되돌릴 때 선명하게
  { const M = H.filter(x => x.md); if (M.length >= 12) for (const x of M.slice(0, M.length - 11)) delete x.md; }
  for (const x of H) if (x.full) { if (!x.th) x.th = await thumb(x.full); if (!x.cr) x.cr = x.full; delete x.full; }
  { const M = H.filter(x => x.cr); if (M.length >= 12) for (const x of M.slice(0, M.length - 11)) delete x.cr; }
  H.push(e); if (H.length > 30) H.splice(0, H.length - 30);
  s.p.photoId = e.id;
  if (cloudOk()) U.cloud.putPhoto(e.id, url).then(() => { e.cl = 1; U.save && U.save(); toast('사진 원본을 클라우드에도 보관했습니다.'); }).catch(er => { console.error(er); toast('클라우드에 사진을 올리지 못했습니다: ' + er.message); });
}
async function histSync(s) { // 지금 사진이 클라우드에 없으면 올린다
  if (!cloudOk() || !s.p.photo) return; seedHist(s); const H = histOf(s), cur = H.find(x => x.id === s.p.photoId) || H[H.length - 1];
  if (cur && !cur.cl) { if (!cur.th) cur.th = await thumb(s.p.photo); delete cur.full; s.p.photoId = cur.id; try { await U.cloud.putPhoto(cur.id, s.p.photo); cur.cl = 1; U.save && U.save(); } catch (e) { console.error(e); } }
}
const clubNm = (s, id) => (s.w.clubs[id] || {}).name || '';
U.photoHistory = function () {
  const s = S(); if (!s || !s.p) return; seedHist(s);
  const draw = (close, grid) => {
    const H = histOf(s).slice().reverse();
    grid.replaceChildren(...(H.length ? H.map(e => { const cur = e.id === s.p.photoId || (!s.p.photoId && e === H[0]);
      const img = h('img', { src: e.th || e.full || '', alt: '', class: 'phimg' });
      if (!e.th && !e.full && e.cl && cloudOk()) U.cloud.getPhoto(e.id).then(u => { img.src = u; }).catch(() => {});
      return h('div', { class: 'phcard' + (cur ? ' cur' : '') }, img,
        h('div', { class: 'phm' }, h('b', null, `${e.age}세`), h('small', { class: 'mute' }, [e.d != null && C.fmtDateY ? C.fmtDateY(e.d) : e.y, clubNm(s, e.club)].filter(Boolean).join(' · ')), h('small', { class: 'mute' }, e.cl ? '☁ 클라우드 원본 있음' : '이 기기 저장 파일에만'),
          // v60: 등록한 사진의 나이·구단을 직접 바꿀 수 있다 (선수 카드도 이 나이·구단 기준으로 사진을 고른다)
          h('div', { class: 'phedit' }, h('input', { type: 'number', min: 10, max: 50, value: String(e.age), class: 'ngin sm', title: '이 사진의 나이', onchange: ev => { const v = Math.round(+ev.target.value); if (v >= 10 && v <= 50) { e.age = v; histOf(s).sort((a, b) => a.age - b.age || (a.ts || 0) - (b.ts || 0)); U.save && U.save(); draw(close, grid); } } }), h('small', { class: 'mute' }, '세'),
            h('select', { class: 'ngsel', title: '이 사진의 구단', onchange: ev => { e.club = ev.target.value || null; U.save && U.save(); draw(close, grid); } }, h('option', { value: '' }, '구단 없음'), ...[...new Set((s.clubsJoined || []).map(j => j.club).concat(s.car.club ? [s.car.club] : []))].filter(id => s.w.clubs[id]).map(id => { const o = h('option', { value: id }, clubNm(s, id)); if (id === e.club) o.selected = true; return o; })))),
        cur ? h('span', { class: 'chip good' }, '지금 사진') : h('div', { class: 'phb' },
          h('button', { class: 'btn sm', onclick: async () => { let u = null; if (e.cl && cloudOk()) { try { u = await U.cloud.getPhoto(e.id); } catch (er) { u = null; } } u = u || e.cr || e.full || e.th; if (u) S().p.photoAI = !!e.ai; if (!u) return toast('사진을 찾지 못했습니다.'); s.p.photo = u; s.p.photoId = e.id; U.save && U.save(); toast('이 사진으로 되돌렸습니다.'); draw(close, grid); U.stay && U.stay(); } }, '이 사진으로'),
          h('button', { class: 'btn ghost sm', onclick: () => { const A = histOf(s), i = A.indexOf(e); if (i >= 0) A.splice(i, 1); if (e.cl && cloudOk()) U.cloud.delPhoto(e.id).catch(() => {}); U.save && U.save(); draw(close, grid); } }, '지우기')));
    }) : [h('div', { class: 'empty' }, '아직 사진 기록이 없습니다.')]));
  };
  histSync(s);
  U.overlay(close => { const grid = h('div', { class: 'phgrid' }); draw(close, grid);
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '프로필 사진'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, '사진 기록')),
      h('div', { class: 'body', style: { display: 'grid', gap: '12px' } },
        h('div', { class: 'mute', style: { fontSize: '12px', lineHeight: 1.5 } }, cloudOk() ? '사진을 바꿀 때마다 그때의 나이·소속과 함께 남습니다. 원본은 클라우드 계정(저장 파일과 같은 곳)에 보관되어 다른 기기에서도 되돌릴 수 있습니다.' : '사진을 바꿀 때마다 그때의 나이·소속과 함께 작은 사본이 저장 파일에 남습니다. 설정에서 클라우드에 로그인하면 원본도 계정에 보관됩니다.'),
        grid, h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, h('button', { class: 'btn sm', onclick: () => { close(); setTimeout(() => U.pickPhoto(), 60); } }, '새 사진 올리기'), U.ai ? h('button', { class: 'btn ghost sm', onclick: () => { close(); setTimeout(() => U.ai.open(), 60); } }, 'AI로 만들기') : null, h('button', { class: 'btn ghost sm', onclick: () => close() }, '닫기')))];
  }, { cls: 'phbox', clickClose: true });
};
// 내 선수 > 경력: 사진 변천 (나이순 띠)
U.photoHistSec = function (s) {
  if (!s || !s.p) return null; const H = histOf(s); if (!H.length && !s.p.photo) return null; seedHist(s);
  const L = histOf(s);
  return h('div', { class: 'sec' }, h('h3', null, '사진 기록', h('small', { class: 'mute', style: { fontWeight: 400, marginLeft: '8px', fontSize: '12px' } }, `${L.length}장`)),
    h('div', { class: 'in' }, h('div', { class: 'phstrip' }, ...L.map(e => h('button', { class: 'phs' + (e.id === s.p.photoId ? ' cur' : ''), title: `${e.age}세 · ${clubNm(s, e.club)}`, onclick: () => U.photoHistory() }, h('img', { src: e.th || e.full || '', alt: '' }), h('small', null, `${e.age}세`)))),
      h('button', { class: 'btn ghost sm', style: { marginTop: '8px' }, onclick: () => U.photoHistory() }, '사진 기록 보기')));
};
U.photoMenu = () => {
  const p = U.myPhoto();
  U.overlay(close => [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '프로필 사진')),
    h('div', { class: 'body', style: { display: 'grid', gap: '12px', justifyItems: 'center' } }, U.avatar(132),
      h('div', { class: 'mute', style: { fontSize: '12px', textAlign: 'center', lineHeight: 1.5 } }, '홈 카드 · 프로필 · 옆 메뉴 · 경기 중계 · 2D 장면(내 선수 원) · 스토리 · 시즌 결산에 보입니다. 복사한 이미지는 \'붙여넣기\'나 Ctrl+V(⌘V)로 바로 넣을 수 있고, 투명 배경은 그대로 유지됩니다.'),
      h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' } },
        h('button', { class: 'btn sm', onclick: () => { close(); setTimeout(() => U.pickPhoto(), 60); } }, p ? '다른 사진 올리기' : '사진 올리기'),
        h('button', { class: 'btn sm ghost', onclick: async () => { const u = await U.pasteUrl(); if (!u) return; close(); setTimeout(() => U.pastePhoto(u), 60); } }, '붙여넣기'),
        U.ai ? h('button', { class: 'btn ghost sm', onclick: () => { close(); setTimeout(() => U.ai.open(), 60); } }, 'AI로 만들기') : null,
        h('button', { class: 'btn ghost sm', onclick: () => { close(); setTimeout(() => U.photoHistory(), 60); } }, `사진 기록${(S().p.photoHist || []).length ? ` (${S().p.photoHist.length})` : ''}`),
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
  if (U.txTodo) t.push(...U.txTodo(s));
  if (U.ai) t.push(...U.ai.todo(s)); // v65: 이적·새 시즌 → AI 프로필 사진
  const sp = (L.spOff || []).length; if (sp) t.push([`스폰서 제안 ${sp}건`, '재무 탭에서 답하기', () => { U.st.wcpt = 'fin'; U.setTab('profile'); }]);
  // v54: 관심 구단은 '새로 생기거나 단계가 오른 구단'만 (에이전트 탭을 열면 확인한 것으로)
  { const vis = C.WCL && C.WCL.visible ? C.WCL.visible(s) : [], seen = new Set(s.wc.intSeen || []), nw = vis.filter(x => !seen.has(x.c + ':' + x.lv)).length; if (nw) t.push([`관심 구단 소식 ${nw}건`, '이적센터에서 보기', () => { s.wc.intSeen = vis.map(x => x.c + ':' + x.lv); U.save && U.save(); U.setTab('txc'); }]); }
  const of = (s.offers || []).length; if (of && s.phase === 'window') t.push([`이적 제안 ${of}건`, '홈에서 결정', () => U.setTab('career')]);
  if (s.ss && s.ss.inj > 0) t.push(['부상 중', `복귀까지 약 ${s.ss.inj}일`, () => { U.st.wcpt = 'inj'; U.setTab('profile'); }, 1]);
  if (s.ss && C.suspAll && C.suspAll(s.ss) > 0) { const B = s.ss.suspC || {}, L0 = [['dom', '국내 대회'], ['lg', '리그'], ['cont', '대륙 대회'], ['yth', '유스']].filter(([k]) => B[k] > 0).map(([k, l]) => `${l} ${B[k]}경기`); t.push(['출장 정지', L0.join(' · ') || `${s.ss.susp}경기 남음`, null, 1]); }
  { const of = U.clubOffers ? U.clubOffers() : []; if (of.length) t.push([`재계약 제안 ${of.length}건`, '내 구단에서 답하기', () => { U.st.clubv = { tab: 'req' }; U.setTab('club'); }]); }
  { const q = s.wc.req, pe = q ? q.log.filter(x => x.st === 'pend').length : 0; if (pe) t.push([`검토 중인 요청 ${pe}건`, '내 구단 · 답이 오면 알려 드립니다', () => { U.st.clubv = { tab: 'req' }; U.setTab('club'); }, 1]); }
  return t;
}
U.bellCount = () => { const s = S(); if (!s || !s.wc) return 0; const seen = s.wc.nSeen || 0; return bellItems(s).filter(x => x.n > seen).length + (U.inboxNew ? U.inboxNew(s).length : 0); };
U.bellBtn = () => {
  const s = S(); if (!s || !s.wc) return null;
  const n = U.bellCount(), todo = bellTodo(s).filter(x => !x[3]).length; // v57: 상태 안내(부상·징계·검토 중)는 ! 표시에서 뺀다
  return h('button', { class: 'gear bell' + (n ? ' has' : ''), title: '알림', 'aria-label': `알림${n ? ` ${n}개 새로 옴` : ''}`, onclick: e => U.openBell(e.currentTarget) },
    U.svg('<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>'),
    n || todo ? h('i', { class: 'bdot' }, n ? (n > 9 ? '9+' : String(n)) : '!') : null);
};
U.openBell = btn => {
  const old = document.querySelector('.bellpop'); if (old) { old.remove(); return; }
  const s = S(); if (!s || !s.wc) return;
  const seen = s.wc.nSeen || 0, todo = bellTodo(s);
  const go = f => { pop.remove(); if (f) f(); };
  // v59: 받은 소식(이적·카드·재계약)을 맨 위에 고정하지 않고 날짜순으로 섞는다 · X로 하나씩, '모두 삭제'로 한꺼번에 지운다
  const hid = () => new Set(s.wc.bHid || []), keyOf = x => (x.k || '') + '|' + (x.d || 0) + '|' + x.t;
  const hide = keys => { const H = s.wc.bHid = (s.wc.bHid || []).concat(keys); if (H.length > 400) s.wc.bHid = H.slice(-400); };
  const rows = () => { const H = hid();
    const ib = (s.wc.inbox || []).map(it => ({ ib: it, n: 1e9, d: it.d, t: it.t, k: it.k === 'req' ? '내 구단' : it.k === 'card' ? '카드' : '이적', nw: !it.ack, go: () => U.inboxGo(it) }));
    const L = ib.concat(bellItems(s).filter(x => !H.has(keyOf(x))).map(x => Object.assign(x, { nw: x.n > seen })));
    return L.sort((a, b) => (b.d || 0) - (a.d || 0) || (b.nw - a.nw) || (b.n - a.n)).slice(0, 50); };
  const del = x => { if (x.ib) { const a = s.wc.inbox, i = a.indexOf(x.ib); if (i >= 0) a.splice(i, 1); } else hide([keyOf(x)]); U.save && U.save(); fill(); };
  const delAll = () => { const L = rows(); s.wc.inbox = []; hide(L.filter(x => !x.ib).map(keyOf)); U.save && U.save(); fill(); };
  const pop = h('div', { class: 'bellpop', role: 'dialog', 'aria-label': '알림' });
  const fill = () => { const L = rows();
    U.rc(pop, 
      h('div', { class: 'bph' }, h('b', null, '알림'), h('span', { style: { display: 'flex', gap: '6px' } }, L.length ? h('button', { class: 'btn ghost sm', onclick: delAll }, '모두 삭제') : null, h('button', { class: 'btn ghost sm', onclick: () => go(null) }, '닫기'))),
      todo.length ? h('div', { class: 'bptodo' }, h('div', { class: 'bpsub' }, '할 일 · 상태'), ...todo.map(([t, sub, f, st]) => h('button', { class: 'bpt' + (st ? ' st' : ''), onclick: f ? () => go(f) : null, disabled: f ? null : true }, h('b', null, t), h('small', { class: 'mute' }, sub)))) : null,
      L.length ? h('div', { class: 'bplist' }, ...L.map(x => h('div', { class: 'bprow' },
        h('button', { class: 'bpi' + (x.nw ? ' new' : '') + (x.s > 0 ? ' pos' : x.s < 0 ? ' neg' : '') + (x.ib ? ' ib' : ''), onclick: () => go(x.go) },
          h('span', { class: 'bpk' }, x.k), h('span', { class: 'bpx' }, h('span', null, x.t), h('small', { class: 'mute' }, `${x.sub ? x.sub + ' · ' : ''}${x.d ? fmtD(x.d) : ''}${x.ib && x.nw ? ' · 확인 전' : ''}`))),
        h('button', { class: 'bpdel', title: '이 알림 삭제', 'aria-label': '알림 삭제', onclick: e => { e.stopPropagation(); del(x); } }, '×')))) : h('div', { class: 'empty', style: { padding: '18px' } }, '알림이 없습니다.'));
  };
  fill();
  document.body.append(pop);
  const r = btn.getBoundingClientRect(), W = pop.offsetWidth; pop.style.top = (r.bottom + 8) + 'px'; pop.style.left = Math.max(8, Math.min(r.right + 6 - W, document.documentElement.clientWidth - W - 8)) + 'px';
  s.wc.nSeen = s.wc.nN || 0; U.save && U.save();
  const act = todo.filter(x => !x[3]).length + (U.inboxNew ? U.inboxNew(s).length : 0), dot = btn.querySelector('.bdot'); if (dot && !act) dot.remove(); else if (dot) dot.textContent = '!';
  btn.classList.remove('has');
  const off = e => { if (!pop.contains(e.target) && !btn.contains(e.target)) { pop.remove(); document.removeEventListener('pointerdown', off, true); } };
  setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
  const esc = e => { if (e.key === 'Escape' && pop.isConnected) { e.stopPropagation(); pop.remove(); document.removeEventListener('keydown', esc, true); } };
  document.addEventListener('keydown', esc, true);
};

// ================= 경기 전 브리핑 =================
// v79.5: 브리핑 대회 로고 키
const bfKey = (s, f) => { const w = s.w, c = w.clubs[s.ss && s.ss.club], nat = c && w.lg[c.lg] ? w.lg[c.lg].nation : null; return f.k === 'L' ? (c && c.lg) : f.k === 'C' ? `C:${nat}:cup` : f.k === 'LC' ? `C:${nat}:lcup` : f.k === 'E' ? f.comp : null; };
const KN = ss => ({ L: '리그', C: ss.cupName || '컵', LC: ss.lcupName || '리그컵', E: '대륙 대회', N: 'A매치', Y: '유스·리저브' });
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
  const out = ss.inj > 0 ? '부상으로 결장 예정' : C.suspOf && C.suspOf(ss, f.k) > 0 ? '출장 정지로 결장' : null;
  rows.push(kv('내 역할', h('span', { style: { display: 'inline-flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap' } }, out ? h('b', { class: 'dn' }, out) : null, !out && U.ROLECHIP && ss.role ? U.ROLECHIP(ss.role) : null, !out && sel.length ? h('small', { class: 'mute' }, `최근 ${sel.length}경기 선발 ${st5}회`) : null)));
  return h('div', { class: 'panel brief' },
    h('div', { class: 'ph', style: { padding: '12px 16px' } }, h('b', null, '경기 전 브리핑'), h('span', { class: 'chip' + (dd <= 1 ? ' gold' : '') }, dTxt)),
    h('div', { style: { display: 'grid', gap: '8px', padding: '0 16px 14px' } },
      h('div', { class: 'bfh' }, h('span', { class: 'chip' }, U.compIco ? U.compIco(bfKey(s, f), 13) : null, comp), h('span', { class: 'mute' }, `${fmtD(f.d)} · ${f.nat ? (f.stage || '대표팀') : [f.k === 'E' || f.k === 'C' || f.k === 'LC' ? f.stage : '', f.home == null ? '' : f.home ? '홈' : '원정'].filter(Boolean).join(' · ')}`), oppEl),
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
  const s = S(); if (!s || !s.wc || !s.ss || U.NO2D) return null; // v79.4: 2D 장면 재현 비활성화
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
  if (U.NO2D) return null; // v79.4: 2D 장면 재현 비활성화 (저장된 명장면 목록은 그대로 둔다)
  const F = U.favArr ? U.favArr(s) : ((s.wc && s.wc.fav) || []);
  const nameOf = id => C.MD && C.MD.nameOf ? C.MD.nameOf(id, s) : String(id);
  const play = i => U.scenePopup({ list: F.map(x => ({ teams: x.teams, key: x.key, title: x.title, sub: x.sub, ev: x.ev, names: x.names })), start: i, nameOf, onClose: () => U.stay && U.stay() });
  const body = F.length ? h('div', { class: 'favl' }, ...F.map((x, i) => h('div', { class: 'favr' },
    h('button', { class: 'rpbtn', title: '다시 보기', onclick: () => play(i) }, '▶'),
    h('div', { class: 'favt', onclick: () => play(i) }, h('b', null, x.sub || ''), h('small', { class: 'mute' }, `${x.title || ''}${x.age ? ` · ${x.age}세` : ''}`)),
    h('button', { class: 'btn ghost sm', title: '목록에서 빼기', onclick: () => { F.splice(i, 1); U.save && U.save(); U.stay && U.stay(); } }, '빼기'))))
    : h('div', { class: 'empty' }, '장면 다시보기 팝업에서 ☆ 명장면 저장을 누르면 여기에 모입니다.');
  return h('div', { class: 'sec' }, h('h3', null, '명장면', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, F.length ? ` ${F.length}/30` : '')),
    h('div', { class: 'in', style: { display: 'grid', gap: '10px' } }, s.wc && s.ss ? U.wcReelBar(true) : null, F.length > 1 ? h('button', { class: 'btn ghost sm', style: { justifySelf: 'start' }, onclick: () => U.scenePopup({ list: F.map(x => ({ teams: x.teams, key: x.key, title: x.title, sub: x.sub, ev: x.ev, names: x.names })), start: 0, auto: true, nameOf }) }, '▶ 명장면 이어 보기') : null, body));
};

// ================= PC 단축키 =================
const KEYS = [['Space', '다음 경기 진행 (중계 중에는 재생·일시정지, 장면 팝업에서는 다시 보기)'], ['← / →', '달력 이전·다음 달 (장면 팝업에서는 이전·다음 장면)'], ['Esc', '팝업·알림 닫기'], ['T', '이적센터'], ['C', '선수 카드'], ['M', '알림·받은 소식'], ['P', '내 프로필'], ['B', '데이터센터'], ['?', '이 도움말']];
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
    if (U.S() && U.S().mode === 'world' && U.worldNext) { e.preventDefault(); U.worldNext(); return; } // v68: 관전 모드도 Space = 다음 경기일
    const b = document.querySelector('#runBtn > .btn:not(.ghost)') || document.querySelector('.top .contb');
    if (visible(b)) { e.preventDefault(); b.click(); }
  } else if (/^b$/i.test(e.key) && U.S() && U.S().mode === 'world') { e.preventDefault(); U.st.statsK = 'dc'; U.setTab('stats');
  } else if (/^[tcmpb]$/i.test(e.key) && U.S() && U.S().wc) { // v58: T 이적 센터 · C 선수 카드 · M 받은 소식 · P 내 프로필 · B 데이터센터
    const k = e.key.toLowerCase(); e.preventDefault();
    if (k === 't') { U.setTab('txc'); } else if (k === 'c') { U.cardView && U.cardView(-1); } else if (k === 'm') { const b = document.querySelector('.bell'); if (b) b.click(); } else if (k === 'p') { U.openMe && U.openMe(); } else if (k === 'b') { U.setTab('dc'); }
  } else if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    const hd = document.querySelector('#calWrap .calhd') || document.querySelector('.calhd'); if (!hd) return;
    const b = [...hd.querySelectorAll(':scope > button')].find(x => x.textContent.trim() === (e.key === 'ArrowLeft' ? '◂' : '▸'));
    if (visible(b)) { e.preventDefault(); b.click(); }
  }
});
})(window);
// ================= 대회 테마 · 큰 행사 연출 (v53) =================
(function (G) {
const C = G.TC, U = G.TCUI, h = U.h;
// 대회별 테마 색 (팝업 조명·행사 배너). kk = 위쪽 영문 표기
const TH = {
  UCL: { c: '#3d6bff', c2: '#a9bcff', kk: 'UEFA CHAMPIONS LEAGUE', fx: 'stars' }, UEL: { c: '#ff7a1a', c2: '#ffc08a', kk: 'UEFA EUROPA LEAGUE', fx: 'sweep' },
  UECL: { c: '#22c47a', c2: '#9ff0c8', kk: 'UEFA CONFERENCE LEAGUE', fx: 'sweep' }, LIB: { c: '#d9a93b', c2: '#f5dc9b', kk: 'CONMEBOL LIBERTADORES', fx: 'sweep' },
  SUD: { c: '#3d8bff', c2: '#a8ccff', kk: 'CONMEBOL SUDAMERICANA', fx: 'sweep' }, ACL: { c: '#e4b03c', c2: '#f7dc9a', kk: 'AFC CHAMPIONS LEAGUE', fx: 'sweep' }, CCC: { c: '#4fb2ff', c2: '#b8e0ff', kk: 'CONCACAF CHAMPIONS CUP', fx: 'sweep' },
  WC: { c: '#d4af37', c2: '#f7e3a1', kk: 'FIFA WORLD CUP', fx: 'gold' }, EURO: { c: '#3a66ff', c2: '#b0c2ff', kk: 'UEFA EURO', fx: 'sweep' }, COPA: { c: '#e2453a', c2: '#ffb3ad', kk: 'COPA AMÉRICA', fx: 'sweep' },
  ASIA: { c: '#18a88f', c2: '#9be8da', kk: 'AFC ASIAN CUP', fx: 'sweep' }, AFCON: { c: '#2fa84f', c2: '#a9e5b8', kk: 'AFRICA CUP OF NATIONS', fx: 'sweep' }, GOLD: { c: '#e3b341', c2: '#f6dfa0', kk: 'CONCACAF GOLD CUP', fx: 'sweep' },
  UNL: { c: '#5b7cfa', c2: '#c2cdff', kk: 'NATIONS LEAGUE', fx: 'sweep' }, NT: { c: '#d6453d', c2: '#ffb1ab', kk: 'INTERNATIONAL', fx: 'sweep' },
  CUP: { c: '#22a35a', c2: '#a8e6c0', kk: 'DOMESTIC CUP', fx: 'sweep' }, LCUP: { c: '#13958f', c2: '#9fe3df', kk: 'LEAGUE CUP', fx: 'sweep' }, LG: { c: '#2f6fd6', c2: '#a9c4f5', kk: 'LEAGUE', fx: 'sweep' },
  YTH: { c: '#7b8494', c2: '#c9ced7', kk: 'YOUTH', fx: 'sweep' }, TW: { c: '#e5484d', c2: '#ffb0b2', kk: 'TRANSFER WINDOW', fx: 'clock' }
};
U.THEMES = TH;
// 글자(대회 이름·경기 제목)로 테마 고르기
U.compTheme = function (txt, hint) {
  const t = String(txt || '') + ' ' + String(hint || '');
  const k = /챔피언스리그 엘리트|AFC 챔피언스/.test(t) ? 'ACL' : /챔피언스리그|UCL/.test(t) ? 'UCL' : /유로파/.test(t) ? 'UEL' : /컨퍼런스/.test(t) ? 'UECL' : /리베르타도레스/.test(t) ? 'LIB' : /수다메리카나/.test(t) ? 'SUD' : /CONCACAF 챔피언스/.test(t) ? 'CCC'
    : /월드컵/.test(t) ? 'WC' : /UEFA 유로|EURO|유로 20\d\d/.test(t) ? 'EURO' : /코파 아메리카/.test(t) ? 'COPA' : /아시안컵/.test(t) ? 'ASIA' : /아프리카 네이션스/.test(t) ? 'AFCON' : /골드컵/.test(t) ? 'GOLD' : /네이션스리그/.test(t) ? 'UNL'
    : /A매치|친선|대표/.test(t) ? 'NT' : /유스|U\d\d/.test(t) ? 'YTH' : /리그컵|EFL컵|카라바오|쿠프 드 라 리그/.test(t) ? 'LCUP' : /컵|코파 델 레이|포칼|코파 이탈리아|쿠프 드 프랑스|FA컵|토너먼트/.test(t) ? 'CUP' : 'LG';
  return Object.assign({ k }, TH[k]);
};
U.themeStyle = th => th ? { '--th': th.c, '--th2': th.c2 } : null;
// ---- 큰 행사: 이적시장 개장·마감 · 리그 개막·최종 라운드 · 대륙 클럽 대회 개막·결승 · 국가대항전 개막·결승 ----
const inT = (T, nat) => (T.g || []).some(g => (Array.isArray(g) ? g : (g && (g.t || g.teams)) || []).includes(nat));
U.bigEvents = function (S, a, b, all) {
  const w = S.w, cal = w.cal, out = []; if (!cal || (!all && C.cfg && C.cfg.bigBan === false)) return out;
  const fol = (k, id) => U.isFollow ? U.isFollow(k, id) : false; // v55: 팔로우한 대회·리그만 (내 대회는 늘)
  const add = (d, key, o) => { if (d > a && d <= b) out.push(Object.assign({ d, key }, o)); };
  // 이적시장
  for (let d = a + 1; d <= b; d++) { const tw = C.txWindowAt(d); if (!tw) continue; const nm = tw.kind === 'summer' ? '여름 이적시장' : '겨울 이적시장';
    if (d === tw.d0) add(d, 'tw0|' + d, { th: 'TW', title: `${nm} 개장`, sub: `${C.fmtDateY(tw.d0)} ~ ${C.fmtDateY(tw.d1)} · 구단들이 움직이기 시작합니다`, kind: 'open' });
    if (d === tw.d1) add(d, 'tw1|' + d, { th: 'TW', title: `${nm} 마감일`, sub: '이날 자정에 문이 닫힙니다 · 마지막 거래를 지켜보세요', kind: 'deadline' }); }
  // 내 리그
  const lg0 = C.leagueOf ? C.leagueOf(S) : null, lgIds = [...new Set([lg0 && lg0.id].concat(U.follow ? U.follow().lg || [] : []).filter(Boolean))];
  for (const lid of lgIds) { const lg = w.lg[lid], LS = lg && cal.lg && cal.lg[lid];
  if (LS && LS.dates && LS.dates.length) { const n = w.lg[lg.id] ? w.lg[lg.id].name : lg.name;
    add(LS.dates[0], 'lg0|' + lg.id + '|' + LS.dates[0], { th: 'LG', kk: (n || 'LEAGUE').toUpperCase(), title: `${n} 개막`, sub: `${S.ss ? S.ss.label + ' 시즌 ' : ''}첫 라운드`, kind: 'open', lg: lg.id });
    add(LS.dates[LS.dates.length - 1], 'lg1|' + lg.id + '|' + LS.dates[LS.dates.length - 1], { th: 'LG', kk: (n || 'LEAGUE').toUpperCase(), title: `${n} 최종 라운드`, sub: '마지막 경기 · 우승·대륙 대회·강등이 이날 결정됩니다', kind: 'final', lg: lg.id }); } }
  // 대륙 클럽 대회: UCL·UEL 은 늘, 나머지는 내 구단이 나갈 때
  for (const k in cal.cont || {}) { const cs = cal.cont[k], code = cs.k || k.split(':')[0]; if (!cs.dates || !cs.dates.length) continue;
    const mine = S.ss && S.ss.cont === code; if (!(mine || fol('comp', code))) continue;
    const nm = (C.COMPS[code] || {}).name || cs.name || code;
    add(cs.dates[0], 'ct0|' + k, { th: TH[code] ? code : 'UCL', title: `${nm} 개막`, sub: mine ? '우리 팀도 출전합니다' : '유럽 최고의 무대가 열립니다', kind: 'open', ck: code });
    add(cs.dates[cs.dates.length - 1], 'ct1|' + k, { th: TH[code] ? code : 'UCL', title: `${nm} 결승`, sub: '빅이어의 주인이 가려집니다'.replace('빅이어', code === 'UCL' ? '빅이어' : '트로피'), kind: 'final', ck: code }); }
  // 국가대항전: 월드컵·유로·코파는 늘, 다른 대륙 대회는 우리 나라가 나갈 때
  const nat = S.p && S.p.nat;
  for (const k in cal.intl || {}) { const T = cal.intl[k]; if (!T || !T.dates || !T.dates.length || !C.TDEF[T.k]) continue;
    const mine = nat && inT(T, nat); if (!(mine || fol('comp', T.k))) continue;
    add(T.dates[0], 'it0|' + T.key, { th: T.k, title: `${T.y} ${T.n} 개막`, sub: mine ? `${C.natName(nat)}도 나섭니다` : `${T.size}개국이 모입니다`, kind: 'open', ik: T.k });
    add(T.dates[T.dates.length - 1], 'it1|' + T.key, { th: T.k, title: `${T.y} ${T.n} 결승`, sub: '세계가 지켜보는 마지막 경기', kind: 'final', ik: T.k }); }
  out.sort((x, y) => x.d - y.d);
  return out;
};
const seenOf = S => S.bigSeen || (S.bigSeen = {});
U.bigNext = (S, a, b) => { const sn = seenOf(S); return U.bigEvents(S, a, b).find(e => !sn[e.key]) || null; };
// v55 결승 하이라이트: 배너를 띄우는 대회의 결승이 (a, b] 사이에 끝났으면 경기 상세 + 골 장면 모아보기
U.finalHl = function (S, a, b) {
  if (!C.cfg || C.cfg.bigFinal === false || !S.w.cal) return false; const w = S.w, seen = S.bigHl || (S.bigHl = {}), st = U.liveSt ? U.liveSt() : null; if (!st) return false;
  for (const e of U.bigEvents(S, a - 1, b)) { if (e.kind !== 'final' || seen[e.key] || e.d > b) continue;
    const k = e.key.slice(4), rows = (w.cal.h[k] || w.cal.h[((w.cal.cont || {})[k] || {}).key] || {}).rows || [];
    const r = rows.slice().reverse().find(x => /^결승/.test(String(x[0]))); if (!r || r[8] > b) continue; seen[e.key] = 1;
    const nat = e.key.startsWith('it1'), id = x => nat ? x : C.cidOf(w, x), dd = C.MD.decode(st, r), title = e.title;
    U.showMatch({ title, a: id(r[1]), b: id(r[2]), ga: r[3], gb: r[4], pw: r[7] != null ? id(r[7]) : null, et: r[9] ? 1 : 0, d: dd, nat, key: title + '|' + r[1] + '|' + r[2], ctx: nat ? { st, grp: 'INTL', key: e.ik, stage: r[0], date: r[8] } : { st, grp: 'CONT', key: e.ck, stage: r[0], date: r[8] }, theme: e.ik || e.ck });
    if (r[3] + r[4] > 0) setTimeout(() => { const bt = [...document.querySelectorAll('.ov button')].reverse().find(x => /골 장면 모아보기/.test(x.textContent)); if (bt) bt.click(); }, 600);
    return true; }
  return false;
};
U.bigMarkThrough = (S, a, b) => { const sn = seenOf(S); for (const e of U.bigEvents(S, a, b)) sn[e.key] = 1; const ks = Object.keys(sn); if (ks.length > 120) for (const k of ks.slice(0, ks.length - 120)) delete sn[k]; };
// 배너 연출
// v79.3: 반짝이는 전체 화면 배너는 없앤다 — 진행 중 갑자기 튀어나와 다른 곳을 누르면 경기 상세가 열리거나 화면 전체를 덮던 문제. 짧은 알림 한 줄로만
U.bigBanner = function (S, e) {
  seenOf(S)[e.key] = 1;
  const th = Object.assign({}, TH[e.th] || TH.LG); if (e.kk) th.kk = e.kk;
  toast(`${th.kk ? th.kk + ' · ' : ''}${e.title}${e.sub ? ' — ' + e.sub : ''}`, 3200);
  return Promise.resolve();
};
U._bigBannerOld = function (S, e, tries) {
  // v78: 다른 팝업(경기 상세 등)이 떠 있으면 덮지 않고, 닫힌 뒤에 띄운다 (오래 기다리면 그냥 넘긴다)
  if (document.querySelector('.ov')) { if ((tries || 0) < 40) setTimeout(() => U.bigBanner(S, e, (tries || 0) + 1), 900); else seenOf(S)[e.key] = 1; return Promise.resolve(); }
  seenOf(S)[e.key] = 1; U.save && U.save();
  const th = Object.assign({}, TH[e.th] || TH.LG); if (e.kk) th.kk = e.kk;
  const fx = h('div', { class: 'bbfx fx-' + (e.kind === 'deadline' ? 'clock' : th.fx) });
  // v54: 떠다니는 별·입자 대신 뒤쪽 큰 앰비언트 빛 (대회 색 두 겹이 천천히 흐른다)
  fx.append(h('b', { class: 'amb a1' }), h('b', { class: 'amb a2' })); if (th.fx === 'stars' || th.fx === 'gold' || e.kind === 'final') fx.append(h('b', { class: 'amb a3' })); // v68: null이 글자로 찍히던 것
  const go = e.lg ? () => U.openComp({ k: 'lg', id: e.lg }) : e.ck ? () => U.openComp({ k: 'cont', id: e.ck }) : e.ik ? () => U.openComp({ k: 'intl', id: e.ik }) : e.th === 'TW' ? () => U.setTab('txm') : null;
  return U.overlay(close => [h('div', { class: 'bigban k-' + e.kind, style: U.themeStyle(th) }, fx,
    h('div', { class: 'bbin' },
      h('div', { class: 'bbkk' }, th.kk), h('div', { class: 'bbd' }, C.fmtDateY(e.d) + (S.w.cal && S.w.cal.d + 1 === e.d ? ' · 내일' : S.w.cal && S.w.cal.d === e.d ? ' · 오늘' : '')),
      h('div', { class: 'bbt' }, e.title), h('div', { class: 'bbs' }, e.sub || ''),
      e.kind === 'deadline' ? h('div', { class: 'bbclock' }, '23:59') : null,
      h('div', { class: 'bbbtn' }, go ? h('button', { class: 'btn ghost', onclick: () => { close(); setTimeout(go, 60); } }, e.th === 'TW' ? '이적시장 보기' : '대회 보기') : null, h('button', { class: 'btn', onclick: () => close() }, '계속'))))], { cls: 'bbbox', clickClose: true });
};
})(window);
