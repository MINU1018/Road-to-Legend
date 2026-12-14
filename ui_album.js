// Road to Legend — v73 선수 앨범: 사진을 마음대로 올려 시즌별로 모아 본다
// 저장 파일 크기를 늘리지 않도록 사진은 이 기기 브라우저 저장소(IndexedDB)에 따로 두고, 저장 파일에는 목록(날짜·나이·소속·설명)만 남긴다.
// 그래서 앨범 사진은 이 기기에서만 보인다 (저장 파일 내보내기·클라우드에는 들어가지 않는다).
(function (G) {
'use strict';
const U = G.TCUI, C = G.TC, h = U.h;
const S = () => U.S();
const toast = (m, t) => U.toast && U.toast(m, t);
const MAXN = 300;
const alb = s => { const W = s.wc; if (!W.album) W.album = { id: 'a' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), list: [] }; return W.album; };
const key = (A, id, t) => `alb${t ? 't' : ''}:${A.id}:${id}`;
const cache = new Map();
async function thumbOf(A, e) { const k = key(A, e.id, 1); if (cache.has(k)) return cache.get(k); const v = await U.kvGet(k); if (v) cache.set(k, v); return v; }
const fullOf = (A, e) => U.kvGet(key(A, e.id));
const readFile = f => new Promise(res => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = () => res(null); r.readAsDataURL(f); });
const loadImg = u => new Promise(res => { const im = new Image(); im.onload = () => res(im); im.onerror = () => res(null); im.src = u; });
function scale(im, M, q) { const k = Math.min(1, M / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); if (U.hasAlpha && U.hasAlpha(c)) { let u = ''; try { u = c.toDataURL('image/webp', q); } catch (e) { /* */ } return /^data:image\/webp/.test(u) ? u : c.toDataURL('image/png'); } let u = ''; try { u = c.toDataURL('image/webp', q); } catch (e) { /* */ } return /^data:image\/webp/.test(u) ? u : c.toDataURL('image/jpeg', q); }
U.albumAdd = async function (files) {
  const s = S(); if (!s || !s.wc) return 0; const A = alb(s); let n = 0;
  for (const f of files) { if (A.list.length >= MAXN) { toast(`앨범은 ${MAXN}장까지입니다.`); break; } if (!/^image\//.test(f.type)) continue;
    const u = await readFile(f); const im = u && await loadImg(u); if (!im) continue;
    const id = 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), full = scale(im, 1600, .85), th = scale(im, 360, .8);
    try { await U.kvSet(key(A, id), full); await U.kvSet(key(A, id, 1), th); } catch (e) { toast('이 기기 저장 공간이 부족합니다.'); break; }
    cache.set(key(A, id, 1), th);
    A.list.push({ id, d: s.w.cal ? s.w.cal.d : 0, y: s.w.year, age: s.p.age, club: s.car && s.car.club, cap: '', kb: Math.round((full.length + th.length) * .75 / 1024) }); n++; }
  if (n) { U.save && U.save(); toast(`앨범에 ${n}장을 넣었습니다.`); }
  return n;
};
U.albumDel = async function (id) { const s = S(), A = alb(s), i = A.list.findIndex(e => e.id === id); if (i < 0) return; A.list.splice(i, 1); await U.kvDel(key(A, id)); await U.kvDel(key(A, id, 1)); cache.delete(key(A, id, 1)); U.save && U.save(); };
U.albumFull = (s, id) => { const A = alb(s), e = A.list.find(x => x.id === id); return e ? fullOf(A, e) : Promise.resolve(null); };
U.albumThumb = (s, id) => { const A = alb(s), e = A.list.find(x => x.id === id); return e ? thumbOf(A, e) : Promise.resolve(null); };
U.albumList = s => s && s.wc && s.wc.album ? s.wc.album.list : [];
const clubNm = (s, id) => (s.w.clubs[id] || {}).name || '';
function viewer(s, id) {
  const A = alb(s); let i = A.list.findIndex(e => e.id === id); if (i < 0) return;
  U.overlay(close => {
    const img = h('img', { class: 'albbig', alt: '' }), meta = h('div', { class: 'albmeta' }), cap = h('input', { class: 'albcap', placeholder: '설명 (예: 데뷔골 세리머니)', maxlength: 80 });
    const draw = async () => { const e = A.list[i]; if (!e) return close(); img.src = (await thumbOf(A, e)) || ''; fullOf(A, e).then(u => { if (u && A.list[i] === e) img.src = u; });
      meta.textContent = `${C.wLabel ? C.wLabel(e.y) : e.y} · ${e.age}세${e.club ? ' · ' + clubNm(s, e.club) : ''} · ${i + 1}/${A.list.length}`; cap.value = e.cap || ''; };
    cap.addEventListener('change', () => { const e = A.list[i]; if (e) { e.cap = cap.value.trim(); U.save && U.save(); } });
    setTimeout(draw, 0);
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '선수 앨범'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, s.p.name)),
      h('div', { class: 'body albview' }, img, meta, cap,
        h('div', { class: 'pcbtns' }, h('button', { class: 'btn sm ghost', onclick: () => { i = (i - 1 + A.list.length) % A.list.length; draw(); } }, '‹ 이전'), h('button', { class: 'btn sm ghost', onclick: () => { i = (i + 1) % A.list.length; draw(); } }, '다음 ›'),
          h('button', { class: 'btn sm ghost', onclick: async () => { const e = A.list[i]; const u = await fullOf(A, e); if (!u) return; const fn = `${s.p.name}_${e.y}_${e.id}.${/webp/.test(u) ? 'webp' : /png/.test(u) ? 'png' : 'jpg'}`; if (U.saveImg) { try { await U.saveImg(u, fn); return; } catch (er) { console.error(er); } } const a = document.createElement('a'); a.href = u; a.download = fn; document.body.append(a); a.click(); a.remove(); } }, '내려받기'),
          h('button', { class: 'btn sm ghost', onclick: async () => { const e = A.list[i]; if (!e) return; if (!confirm('이 사진을 앨범에서 지울까요?')) return; await U.albumDel(e.id); if (!A.list.length) return close(); i = Math.min(i, A.list.length - 1); draw(); U.stay && U.stay(); } }, '지우기')))];
  }, { cls: 'albbox', clickClose: true });
}
U.albumSec = function (s) {
  const A = alb(s), L = A.list.slice().sort((a, b) => b.d - a.d || 0);
  const pick = h('input', { type: 'file', accept: 'image/*', multiple: true, style: { display: 'none' }, onchange: async e => { const fs = [...(e.target.files || [])]; e.target.value = ''; if (fs.length) { await U.albumAdd(fs); U.stay && U.stay(); } } });
  const kb = A.list.reduce((t, e) => t + (e.kb || 0), 0);
  const groups = new Map(); for (const e of L) { const k = e.y; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(e); }
  const grid = h('div', { class: 'albg' });
  for (const [y, es] of groups) { grid.append(h('div', { class: 'albsy' }, C.wLabel ? C.wLabel(y) : String(y)));
    for (const e of es) { const im = h('img', { alt: '', loading: 'lazy' }); thumbOf(A, e).then(u => { if (u) im.src = u; else im.closest('button') && im.closest('button').classList.add('miss'); });
      grid.append(h('button', { class: 'albt', title: e.cap || `${e.age}세`, onclick: () => viewer(s, e.id) }, im, e.cap ? h('small', null, e.cap) : null)); } }
  return h('div', { class: 'sec' }, h('h3', null, '선수 앨범', h('small', { class: 'mute', style: { fontWeight: 400, marginLeft: '8px', fontSize: '12px' } }, `${A.list.length}장${kb ? ` · 약 ${kb >= 1024 ? (kb / 1024).toFixed(1) + 'MB' : kb + 'KB'}` : ''} · 시즌별`)),
    h('div', { class: 'in' }, h('div', { class: 'pccolbar' }, h('button', { class: 'btn sm', onclick: () => pick.click() }, '+ 사진 올리기'), pick, h('span', { class: 'mute', style: { fontSize: '11.5px' } }, '사진은 이 기기에만 보관돼 저장 파일 크기는 늘지 않습니다 (클라우드·저장 파일 내보내기에는 들어가지 않음).')),
      L.length ? grid : h('div', { class: 'empty' }, '아직 사진이 없습니다. 경기·시상식·이적 사진을 올려 보세요.')));
};
})(window);
