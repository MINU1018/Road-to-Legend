// Road to Legend — v77 FotMob식 경기 화면 부품: 선수 원(이니셜·국기·이벤트·평점), 평점 색, 카드, 아이콘 범례, 가상 기자 코멘트
(function (G) {
'use strict';
const U = G.TCUI = G.TCUI || {}, C = G.TC;
const { h } = U;
const FM = U.fm = {};
// 평점 색: 9 이상 파랑 · 7~8.9 초록 · 5~6.9 주황 · 5 미만 빨강
FM.rtc = r => r >= 9 ? 'b' : r >= 7 ? 'g' : r >= 5 ? 'o' : 'r';
FM.rt = (r, cls) => r ? h('span', { class: 'fmrt ' + FM.rtc(+r) + (cls ? ' ' + cls : '') }, (+r).toFixed(1)) : null;
// 이름 머리글자 (한글은 성+이름 첫 글자, 로마자는 이름·성 첫 글자)
FM.ini = n => {
  n = String(n || '').replace(/\(.*?\)/g, '').replace(/[Ⓒ★]/g, '').trim(); const t = n.split(/\s+/).filter(Boolean);
  if (!t.length) return '?';
  if (/[가-힣]/.test(n)) return t.length > 1 ? t[0][0] + t[t.length - 1][0] : n.slice(0, 2);
  return (t.length > 1 ? t[0][0] + t[t.length - 1][0] : t[0].slice(0, 2)).toUpperCase();
};
const ink = c => (U.lum && U.lum(c) > .6) ? '#111' : '#fff';
// 작은 이벤트 아이콘
FM.ic = (k, n, t) => {
  const box = (cls, inner) => h('span', { class: 'fmi ' + cls, title: t || '' }, inner, n > 1 ? h('b', null, n) : null);
  if (k === 'g') return box('g', '⚽');
  if (k === 'o') return box('o', '⚽');
  if (k === 'a') return box('a', U.bootIcon ? U.bootIcon(11) : '🅰');
  if (k === 'y') return box('y', h('i'));
  if (k === 'r') return box('r', h('i'));
  if (k === '2') return box('yr', h('i'));
  if (k === 'in') return box('in', '↑');
  if (k === 'out') return box('out', '↓');
  if (k === 'inj') return box('inj', '+');
  if (k === 'pm') return box('pm', '×');
  if (k === 'ps') return box('ps', '✋');
  if (k === 'nt') return box('nt', '🌐');
  return null;
};
// 선수 원: { name, col, size, nat, rt, ev:[아이콘], me, cap, onclick }
FM.av = function (o) {
  const sz = o.size || 48, img = o.me && U.myPhotoImg ? U.myPhotoImg() : null;
  const face = h('div', { class: 'fmav-c', style: { width: sz + 'px', height: sz + 'px', background: o.col || '#888', color: ink(o.col || '#888'), fontSize: Math.round(sz * (o.lab != null && String(o.lab).length >= 3 ? .28 : .34)) + 'px' } },
    img && img.src ? h('img', { src: img.src, alt: '' }) : o.lab != null ? (o.ovr ? h('span', { class: 'fmlab2' }, h('span', null, o.lab), h('small', { class: 'fmovr' }, String(o.ovr))) : o.lab) : FM.ini(o.name)); // v78: 경기 화면은 포지션 표기 · v79.8: 그 아래 작게 OVR
  const fl = o.nat && U.flag ? h('span', { class: 'fmfl' }, U.flag(o.nat, Math.round(sz * .32))) : null;
  return h('div', { class: 'fmav' + (o.me ? ' me' : ''), style: { width: sz + 'px', height: sz + 'px' }, onclick: o.onclick || null },
    face, o.rt ? FM.rt(o.rt, 'on') : null, fl, o.ovr && img && img.src ? h('span', { class: 'fmovb' }, String(o.ovr)) : null, o.ev && o.ev.length ? h('span', { class: 'fmev' }, ...o.ev.filter(Boolean)) : null);
};
FM.card = (title, ...kids) => h('div', { class: 'fmc' }, title ? h('div', { class: 'fmct' }, title) : null, ...kids.filter(x => x != null));
FM.roleName = pos => { const r = (C.ROLE || {})[pos] || pos; return r === 'GK' ? '골키퍼' : ['CB', 'FB', 'WB'].includes(r) ? '수비수' : ['DM', 'CM', 'AM'].includes(r) ? '미드필더' : ['W', 'ST'].includes(r) ? '공격수' : (pos || ''); };
// 아이콘 범례 (라인업 아래)
FM.legend = () => h('div', { class: 'fmleg' }, ...[['g', '골'], ['o', '자책골'], ['pm', '페널티 실축'], ['ps', '페널티킥 선방'], ['a', '어시스트'], ['in', '교체 투입'], ['out', '교체 아웃'], ['y', '경고'], ['r', '퇴장'], ['2', '경고 누적 퇴장'], ['inj', '부상']].map(([k, t]) => h('div', null, FM.ic(k), h('span', null, t))));
// 가상 기자 이름 (실존 인물 아님)
const REP = ['Elliot Marsh', 'Dario Venn', 'Noah Pryce', 'Mateo Lund', 'Iris Calder', 'Owen Hale', 'Kai Sorensen', 'Lena Voss', '한서진', '박도현', 'Tomas Ivers', 'Rafa Moll'];
FM.reporter = key => { let x = 0; for (const c of String(key)) x = (x * 31 + c.charCodeAt(0)) >>> 0; return REP[x % REP.length]; };
FM.quote = (name, text) => h('div', { class: 'fmc fmq' }, h('div', { class: 'fmqh' }, h('span', { class: 'fmqi' }, '❝'), h('div', null, h('b', null, name), h('small', null, '가상 기자'))), h('p', null, text));
// 가상의 해설 문장 고르기 (같은 경기면 같은 문장)
FM.pick = (key, arr) => { let x = 7; for (const c of String(key)) x = (x * 33 + c.charCodeAt(0)) >>> 0; return arr[x % arr.length]; };
// 골문 그림 (gy: 가운데에서 좌우 m, gz: 높이 m)
FM.goalMouth = (gy, gz, ok) => {
  const x = 8 + ((gy || 0) + 3.66) / 7.32 * 84, y = 34 - Math.min(2.44, Math.max(0, gz || .3)) / 2.44 * 30;
  return U.svg(`<svg viewBox="0 0 100 38" class="fmgm" aria-hidden="true"><g stroke="currentColor" fill="none"><path d="M8 36 V4 H92 V36" stroke-width="2.2"/><g stroke-width=".5" opacity=".35"><path d="M8 12 H92 M8 20 H92 M8 28 H92 M22 4 V36 M36 4 V36 M50 4 V36 M64 4 V36 M78 4 V36"/></g></g>${ok !== false ? `<circle cx="${Math.max(10, Math.min(90, x))}" cy="${Math.max(6, Math.min(34, y))}" r="4" fill="#fff" stroke="#111" stroke-width="1"/>` : ''}</svg>`);
};
// 반쪽 경기장 슈팅 그림 (골문이 아래): dx 골라인에서 거리, dy 좌우
FM.shotPitch = z => {
  if (!z || z.dx == null) return null;
  const X = 34 + Math.max(-32, Math.min(32, z.dy || 0)), Y = 40 - Math.min(38, z.dx);
  return U.svg(`<svg viewBox="-2 -2 72 46" class="fmsp" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width=".55" opacity=".3"><rect x="0" y="0" width="68" height="40" rx="3"/><rect x="13.84" y="23.5" width="40.32" height="16.5"/><rect x="24.84" y="34.5" width="18.32" height="5.5"/><path d="M26.7 23.5 A9.15 9.15 0 0 1 41.3 23.5"/></g><rect x="30.3" y="39.4" width="7.4" height="1.6" rx=".6" fill="currentColor" opacity=".45"/><line x1="${X}" y1="${Y}" x2="${34 + Math.max(-3.4, Math.min(3.4, z.gy || 0))}" y2="40" stroke="#e5484d" stroke-width=".7"/><circle cx="${X}" cy="${Y}" r="2.6" fill="#fff" stroke="#e5484d" stroke-width=".7"/><text x="${X}" y="${Y + 1.2}" font-size="3.2" text-anchor="middle">⚽</text></svg>`);
};
})(window);
