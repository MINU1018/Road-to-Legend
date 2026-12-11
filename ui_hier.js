// v73 선수단 계층 화면 — 피라미드 (구단 화면 '계층' 탭 · 내 구단 · 내 선수 관계 탭 · 선수 프로필 칩)
(function (G) {
'use strict';
const C = G.TC, U = G.TCUI;
const { h, toast } = U;
const HI = () => C.HI;
U.hierChip = function (s, c, pid) { if (!HI() || !c || !c.sq) return ''; const lv = HI().lvOf(s.w, c, pid, s); return h('span', { class: 'hichip l' + lv, title: HI().DESC[lv] }, HI().LV[lv]); };
// 피라미드: 위에서부터 리더 · 영향력 큼 · 있음 · 기타. 줄마다 선수 이름 칩
U.hierPyr = function (s, c, opt) {
  const H = HI() && HI().of(s.w, c, s); if (!H) return h('div', { class: 'empty' }, '선수 명단이 없는 구단입니다.');
  opt = opt || {};
  const rows = [1, 2, 3, 4].map(lv => { const L = H.list.filter(x => x.lv === lv);
    return h('div', { class: 'hirow l' + lv }, h('div', { class: 'hitier' }, h('i', { class: 'hiband' }), h('b', null, HI().LV[lv]), h('small', { class: 'mute' }, `${L.length}명`)),
      h('div', { class: 'hinames' }, ...L.map(x => x.me ? h('span', { class: 'hin me', onclick: () => U.openMe && U.openMe() }, h('em', null, s.p.pos), `${s.p.name} (나)`) : h('span', { class: 'hin', onclick: () => U.openPlayer(x.id) }, h('em', null, x.e[1]), C.pName(s.w, x.e), H.cap === x.id ? h('u', { title: '주장' }, 'C') : null)))); });
  return h('div', { class: 'hipyr' }, ...rows.flatMap((r, i) => [h('i', { class: 'hisg l' + (i + 1) }), r]));
};
const NOTE = '계층은 나이(경험)·이 구단에서 보낸 시간·팀 안 실력 순위·출전·평점으로 정해지고 매주 바뀝니다. 막 입단한 선수, 20세 이하 유망주, 임대 선수는 위로 올라가기 어렵습니다. 팀 리더가 많은 팀은 나쁜 결과에도 분위기가 덜 흔들립니다.';
U.hierClubSec = function (s, id) {
  const c = s.w.clubs[id]; if (!c) return null;
  return h('div', { class: 'sec' }, h('h3', null, '선수단 계층', h('small', { class: 'mute', style: { fontWeight: 400, marginLeft: '8px', fontSize: '12px' } }, 'FM식 4단계')), h('div', { class: 'in' }, U.hierPyr(s, c), h('div', { class: 'mute', style: { fontSize: '11.5px', marginTop: '8px' } }, NOTE)));
};
U.hierMeSec = function (s) {
  if (!HI() || !s.wc || !s.car.club) return null; const c = s.w.clubs[s.car.club]; if (!c || !c.sq) return null;
  const lv = HI().me(s), FX = [null, '요청이 가장 잘 받아들여지고, 팬이 내 편을 들며, 재계약 주급이 약 6% 오릅니다. 주장 제안이 잦습니다.', '요청이 잘 받아들여지고 팬이 어느 정도 내 편을 듭니다. 재계약 주급 약 3% 가산.', '보통. 출전·활약과 시간이 쌓이면 올라갑니다.', '요청이 덜 받아들여지고 재계약 조건이 조금 박합니다. 출전·활약·시간이 쌓이면 올라갑니다.'];
  return h('div', { class: 'sec himine' }, h('h3', null, '팀 내 계층', h('small', { class: 'mute', style: { fontWeight: 400, marginLeft: '8px', fontSize: '12px' } }, c.name)),
    h('div', { class: 'in' }, h('div', { class: 'himehd' }, h('span', { class: 'hichip big l' + lv }, HI().LV[lv]), h('div', null, h('b', null, HI().DESC[lv]), h('small', { class: 'mute' }, FX[lv]))),
      U.hierPyr(s, c), h('div', { class: 'mute', style: { fontSize: '11.5px', marginTop: '8px' } }, NOTE)));
};
})(window);
