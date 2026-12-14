// Road to Legend — v72 테마: 기본 + 디자인 시스템 7종(FotMob·Figma·Framer·Lamborghini·SpaceX·Nike·Apple), 라이트/다크,
// 테마·모드마다 직접 고른 강조색·배경색, 글꼴 3칸(한글 · 영문 본문 · 영문 제목)
(function (G) {
'use strict';
const C = G.TC, U = G.TCUI;
const { h } = U;

// ---------- 영문 글꼴 (md에 적힌 비공개 글꼴 대신 md가 권한 무료 대체 글꼴) ----------
// [표시 이름, CSS 글꼴 이름, Google Fonts family 파라미터]
U.EN_FONTS = {
  kr: ['한글 글꼴 그대로', null, null],
  inter: ['Inter', "'Inter'", 'Inter:wght@300;400;500;600;700;800'],
  sf: ['SF Pro (애플 기기) · Inter', "-apple-system,BlinkMacSystemFont,'SF Pro Text','SF Pro Display','Inter'", 'Inter:wght@300;400;500;600;700;800'],
  geist: ['Geist', "'Geist'", 'Geist:wght@300;400;500;600;700;800'],
  mona: ['Mona Sans', "'Mona Sans'", 'Mona+Sans:wght@400;500;600;700;800'],
  dmsans: ['DM Sans', "'DM Sans'", 'DM+Sans:wght@400;500;600;700;800'],
  roboto: ['Roboto', "'Roboto'", 'Roboto:wght@300;400;500;700'],
  robotoc: ['Roboto Condensed', "'Roboto Condensed'", 'Roboto+Condensed:wght@400;500;600;700'],
  barlow: ['Barlow Condensed', "'Barlow Condensed'", 'Barlow+Condensed:wght@500;600;700;800'],
  oswald: ['Oswald', "'Oswald'", 'Oswald:wght@400;500;600;700'],
  bebas: ['Bebas Neue', "'Bebas Neue'", 'Bebas+Neue'],
  anton: ['Anton', "'Anton'", 'Anton'],
  space: ['Space Grotesk', "'Space Grotesk'", 'Space+Grotesk:wght@400;500;600;700'],
  jet: ['JetBrains Mono', "'JetBrains Mono'", 'JetBrains+Mono:wght@400;500;600;700'],
  playfair: ['Playfair Display', "'Playfair Display'", 'Playfair+Display:wght@500;600;700;800;900'],
  plex: ['IBM Plex Sans', "'IBM Plex Sans'", 'IBM+Plex+Sans:wght@400;500;600;700'],
  saira: ['Saira Condensed', "'Saira Condensed'", 'Saira+Condensed:wght@500;600;700;800']
};
U.KR_FONTS = { pretendard: "'Pretendard Variable',Pretendard", suit: "'SUIT Variable',SUIT", wanted: "'Wanted Sans Variable','Wanted Sans'", plex: "'IBM Plex Sans KR'" };
const KR_FB = "-apple-system,BlinkMacSystemFont,system-ui,'Apple SD Gothic Neo','Malgun Gothic',sans-serif";

// ---------- 테마 ----------
// 색: bg 배경 · p1 상자 · p2 상자 안 칸 · p3 칩·막대 바탕 · ln 선 · fg 글자 · mu 보조 글자 · ac 강조 · oa 강조 위 글자 · hero 다음 경기 같은 주인공 상자 바탕
// 모양: r 상자 · rs 입력·전환 · rb 버튼 · rc 칩 · sharp 모든 모서리 각지게
// 제목: tt 대소문자 · ls 자간 · w 굵기 · 버튼: btn ink(글자색 바탕) | accent(강조색 바탕) | ghost(테두리만) · btt 버튼 대문자 · lbl 'mono'면 작은 라벨을 고정폭 대문자로
U.UITHEMES = {
  base: { n: '기본', d: 'Road to Legend 기본 화면', en: ['kr', 'kr'],
    dark: { bg: '#0b0d11', p1: '#13161c', p2: '#1a1e26', p3: '#232833', ln: '#2a303b', fg: '#eef1f5', mu: '#8b94a3', ac: '#f2c14e', oa: '#1d1503' },
    light: { bg: '#f1f2f4', p1: '#ffffff', p2: '#f1f3f6', p3: '#e6e9ef', ln: '#d8dce4', fg: '#151922', mu: '#5a6372', ac: '#a8740c', oa: '#ffffff' },
    shape: { r: 14, rs: 10, rb: 999, rc: 999 }, head: { tt: 'none', ls: '-.015em', w: 700 }, btn: 'ink' },
  fotmob: { n: 'FotMob', d: '밝은 바탕 · 검정 글자 · 정보 위주의 담백한 상자', en: ['mona', 'mona'],
    light: { bg: '#f5f5f5', p1: '#ffffff', p2: '#f0f0f0', p3: '#e9e9e9', ln: '#e2e2e2', fg: '#222222', mu: '#6b6b6b', ac: '#222222', oa: '#ffffff' },
    dark: { bg: '#121212', p1: '#1d1d1d', p2: '#262626', p3: '#2f2f2f', ln: '#343434', fg: '#f2f2f2', mu: '#9c9c9c', ac: '#f2f2f2', oa: '#121212' },
    shape: { r: 16, rs: 8, rb: 14, rc: 999 }, head: { tt: 'none', ls: '-.01em', w: 700 }, btn: 'ink' },
  figma: { n: 'Figma', d: '흑백 바탕에 파스텔 색 블록 · 알약 버튼 · 고정폭 라벨', en: ['inter', 'inter'], lbl: 'mono',
    light: { bg: '#ffffff', p1: '#ffffff', p2: '#f7f7f5', p3: '#f1f1f1', ln: '#e6e6e6', fg: '#000000', mu: '#5c5c5c', ac: '#000000', oa: '#ffffff', hero: '#dceeb1' },
    dark: { bg: '#0d0d0d', p1: '#161616', p2: '#1f1f1f', p3: '#272727', ln: '#2d2d2d', fg: '#ffffff', mu: '#a6a6a6', ac: '#ffffff', oa: '#000000', hero: '#1f1d3d' },
    shape: { r: 20, rs: 8, rb: 999, rc: 6 }, head: { tt: 'none', ls: '-.025em', w: 600 }, btn: 'ink' },
  framer: { n: 'Framer', d: '검은 작업대 · 흰 알약 버튼 · 파란 강조 · 그라데이션 주인공 상자', en: ['inter', 'mona'],
    dark: { bg: '#090909', p1: '#141414', p2: '#1c1c1c', p3: '#242424', ln: '#262626', fg: '#ffffff', mu: '#999999', ac: '#0099ff', oa: '#ffffff', hero: 'linear-gradient(135deg,#6a4cf5 0%,#d44df0 55%,#ff7a3d 100%)' },
    light: { bg: '#f6f6f6', p1: '#ffffff', p2: '#f0f0f0', p3: '#e7e7e7', ln: '#e1e1e1', fg: '#090909', mu: '#666666', ac: '#0080e0', oa: '#ffffff', hero: 'linear-gradient(135deg,#e7e1ff 0%,#fbe3ff 55%,#ffe6d8 100%)' },
    shape: { r: 20, rs: 10, rb: 999, rc: 6 }, head: { tt: 'none', ls: '-.04em', w: 600 }, btn: 'ink' },
  lambo: { n: 'Lamborghini', d: '완전한 검정 · 금색 버튼 · 각진 모서리 · 대문자 제목', en: ['roboto', 'robotoc'],
    dark: { bg: '#000000', p1: '#181818', p2: '#202020', p3: '#2a2a2a', ln: '#2a2a2a', fg: '#ffffff', mu: '#969696', ac: '#ffc000', oa: '#000000' },
    light: { bg: '#f8f8f8', p1: '#ffffff', p2: '#e6e6e6', p3: '#dcdcdc', ln: '#d0d0d0', fg: '#000000', mu: '#494949', ac: '#ffc000', oa: '#000000' },
    shape: { r: 0, rs: 0, rb: 0, rc: 2, sharp: 1 }, head: { tt: 'uppercase', ls: '.01em', w: 500 }, btn: 'accent', btt: 1 },
  spacex: { n: 'SpaceX', d: '검정과 흰색만 · 테두리 알약 버튼 · 넓은 자간의 대문자', en: ['inter', 'inter'], lbl: 'caps',
    dark: { bg: '#000000', p1: '#0a0a0a', p2: '#131315', p3: '#1b1b1f', ln: '#3a3a3f', fg: '#ffffff', mu: '#a3a3ad', ac: '#ffffff', oa: '#000000' },
    light: { bg: '#f0f0fa', p1: '#ffffff', p2: '#f0f0fa', p3: '#e0e0e8', ln: '#e0e0e8', fg: '#000000', mu: '#5a5a5f', ac: '#000000', oa: '#ffffff' },
    shape: { r: 4, rs: 4, rb: 32, rc: 4 }, head: { tt: 'uppercase', ls: '.08em', w: 700 }, btn: 'ghost', btt: 1 },
  nike: { n: 'Nike', d: '흰 바탕 · 검정 알약 버튼 · 각진 상자 · 큰 대문자 제목', en: ['inter', 'bebas'],
    light: { bg: '#ffffff', p1: '#ffffff', p2: '#f5f5f5', p3: '#e5e5e5', ln: '#e5e5e5', fg: '#111111', mu: '#707072', ac: '#111111', oa: '#ffffff', good: '#007d48', bad: '#d30005' },
    dark: { bg: '#111111', p1: '#1a1a1a', p2: '#242424', p3: '#2e2e2e', ln: '#39393b', fg: '#ffffff', mu: '#9e9ea0', ac: '#ffffff', oa: '#111111', good: '#1eaa52', bad: '#ff4d4f' },
    shape: { r: 0, rs: 24, rb: 999, rc: 999 }, head: { tt: 'uppercase', ls: '.01em', w: 400, big: 1 }, btn: 'ink' },
  apple: { n: 'Apple', d: '양피지 바탕 · 흰 상자 · 파란 알약 버튼 · 조용한 화면', en: ['sf', 'sf'],
    light: { bg: '#f5f5f7', p1: '#ffffff', p2: '#f5f5f7', p3: '#e8e8ed', ln: '#e0e0e0', fg: '#1d1d1f', mu: '#6e6e73', ac: '#0066cc', oa: '#ffffff' },
    dark: { bg: '#000000', p1: '#1c1c1e', p2: '#272729', p3: '#2c2c2e', ln: '#38383a', fg: '#f5f5f7', mu: '#a1a1a6', ac: '#2997ff', oa: '#ffffff' },
    shape: { r: 18, rs: 11, rb: 999, rc: 999 }, head: { tt: 'none', ls: '-.02em', w: 600 }, btn: 'accent' }
};
// v76: 색만이 아니라 화면 구조가 다른 테마 — st(구조): box 상자 · line 줄 구분(상자 없음) · wire 테두리만 · flat 선 없는 면
U.UITHEMES.paper = { n: '지면', d: '상자 없이 굵은 머리줄과 가는 구분선만 · 신문 지면처럼', en: ['inter', 'oswald'], st: 'line', lbl: 'caps',
  light: { bg: '#f7f4ec', p1: '#f7f4ec', p2: '#efeadd', p3: '#e5dfcf', ln: '#d6cfbd', fg: '#1b1a17', mu: '#6b665a', ac: '#b3261e', oa: '#ffffff' },
  dark: { bg: '#121212', p1: '#121212', p2: '#1b1b1b', p3: '#262626', ln: '#3a3a3a', fg: '#f1efe8', mu: '#a29e92', ac: '#ff5a4e', oa: '#121212' },
  shape: { r: 0, rs: 2, rb: 2, rc: 2, sharp: 1 }, head: { tt: 'uppercase', ls: '.03em', w: 600 }, btn: 'ghost', btt: 1 };
U.UITHEMES.wire = { n: '와이어', d: '바탕 없는 얇은 테두리 상자 · 고정폭 라벨 · 설계도 같은 화면', en: ['space', 'jet'], st: 'wire', lbl: 'mono',
  dark: { bg: '#0a0f14', p1: '#0a0f14', p2: '#0f161d', p3: '#16212b', ln: '#2b3a47', fg: '#d9f2ff', mu: '#7d97a8', ac: '#38e1b0', oa: '#04130e' },
  light: { bg: '#f4f8fb', p1: '#f4f8fb', p2: '#eaf1f6', p3: '#dde8ef', ln: '#9fb4c2', fg: '#0d2230', mu: '#4f6676', ac: '#0a8a6a', oa: '#ffffff' },
  shape: { r: 2, rs: 2, rb: 2, rc: 2 }, head: { tt: 'none', ls: '0', w: 600 }, btn: 'ghost' };
U.UITHEMES.tile = { n: '타일', d: '선 하나 없이 색 면으로만 나눈 큰 타일 · 넉넉한 여백', en: ['dmsans', 'dmsans'], st: 'flat',
  dark: { bg: '#15171c', p1: '#1f232b', p2: '#2a2f39', p3: '#353b47', ln: 'transparent', fg: '#f3f4f6', mu: '#9aa1ad', ac: '#ff8a3d', oa: '#1a0d03' },
  light: { bg: '#e9ecf1', p1: '#ffffff', p2: '#f1f3f7', p3: '#e3e7ee', ln: 'transparent', fg: '#111318', mu: '#5d6572', ac: '#e2600f', oa: '#ffffff' },
  shape: { r: 22, rs: 14, rb: 14, rc: 10 }, head: { tt: 'none', ls: '-.02em', w: 700 }, btn: 'accent' };
// v77: FotMob 앱 화면 그대로 — 밝은 회색 바탕, 선 없는 흰 큰 카드, 검정 알약 강조, 초록 포인트
U.UITHEMES.fmapp = { n: 'FotMob 앱', d: '회색 바탕 · 선 없는 큰 흰 카드 · 검정 알약 강조 · 초록 포인트', en: ['inter', 'inter'], st: 'flat',
  light: { bg: '#ebebeb', p1: '#ffffff', p2: '#f4f4f4', p3: '#e9e9e9', ln: '#e4e4e4', fg: '#141414', mu: '#707070', ac: '#141414', oa: '#ffffff', good: '#1f9d55', bad: '#df3b3e' },
  dark: { bg: '#121212', p1: '#1e1e1e', p2: '#282828', p3: '#323232', ln: '#2e2e2e', fg: '#f4f4f4', mu: '#9a9a9a', ac: '#f4f4f4', oa: '#121212', good: '#2fbf71', bad: '#ff5a5f' },
  shape: { r: 22, rs: 999, rb: 999, rc: 999 }, head: { tt: 'none', ls: '-.01em', w: 700 }, btn: 'ink' };
// v79: 구조부터 다른 테마 4종 — 색이 아니라 상자·제목·버튼·탭·옆 메뉴·위쪽 막대의 생김새와 정보 위계가 다르다
U.UITHEMES.mag = { n: '매거진', d: '상자 대신 넓은 여백과 굵은 세리프 제목 · 머리 기호 · 밑줄 탭 · 목차식 옆 메뉴', en: ['inter', 'playfair'], lbl: 'caps',
  light: { bg: '#f6f6f4', p1: '#ffffff', p2: '#f3f3f1', p3: '#e9e9e6', ln: '#e2e2de', fg: '#121212', mu: '#6a6a66', ac: '#c8102e', oa: '#ffffff' },
  dark: { bg: '#121212', p1: '#191919', p2: '#202020', p3: '#2a2a2a', ln: '#2e2e2e', fg: '#f3f3f1', mu: '#9d9d98', ac: '#ff4d5e', oa: '#121212' },
  shape: { r: 2, rs: 0, rb: 0, rc: 0 }, head: { tt: 'none', ls: '-.01em', w: 800 }, btn: 'ink' };
U.UITHEMES.bcast = { n: '중계 그래픽', d: 'TV 중계 자막처럼 — 사선으로 잘린 제목 띠 · 굵은 대문자 · 각진 버튼 · 스코어 막대 같은 위쪽 막대', en: ['inter', 'saira'],
  dark: { bg: '#070b18', p1: '#0f1629', p2: '#162038', p3: '#1f2b48', ln: '#26365a', fg: '#f3f6fc', mu: '#8f9cba', ac: '#c8ff1a', oa: '#070b18' },
  light: { bg: '#eef1f6', p1: '#ffffff', p2: '#f2f4f9', p3: '#e3e8f1', ln: '#d5dbe7', fg: '#0a1124', mu: '#56617a', ac: '#0b3bff', oa: '#ffffff' },
  shape: { r: 3, rs: 2, rb: 2, rc: 2 }, head: { tt: 'uppercase', ls: '.02em', w: 800 }, btn: 'accent' };
U.UITHEMES.game = { n: '게임 메뉴', d: '축구 게임 메뉴처럼 — 빛나는 테두리 · 그라데이션 버튼 · 큰 타일 메뉴 · 각진 숫자', en: ['dmsans', 'anton'],
  dark: { bg: '#0b0919', p1: '#151231', p2: '#1d1940', p3: '#28234f', ln: '#373070', fg: '#f6f4ff', mu: '#a5a0cc', ac: '#22e3ff', oa: '#04131a' },
  light: { bg: '#eceef7', p1: '#ffffff', p2: '#f3f2fb', p3: '#e6e3f6', ln: '#d6d2ef', fg: '#15122c', mu: '#5d5980', ac: '#6236ff', oa: '#ffffff' },
  shape: { r: 14, rs: 12, rb: 12, rc: 8 }, head: { tt: 'uppercase', ls: '.03em', w: 400 }, btn: 'accent' };
U.UITHEMES.pro = { n: '프로 분석', d: '분석 도구처럼 — 촘촘한 정보 · 회색 머리줄이 있는 상자 · 작은 각진 버튼 · 고정폭 숫자', en: ['plex', 'plex'], lbl: 'caps',
  light: { bg: '#f3f4f6', p1: '#ffffff', p2: '#f7f8fa', p3: '#eceef2', ln: '#dde1e7', fg: '#161b26', mu: '#647084', ac: '#1d4ed8', oa: '#ffffff' },
  dark: { bg: '#0e1117', p1: '#151922', p2: '#1b202a', p3: '#232936', ln: '#2b3240', fg: '#e5e8ee', mu: '#8892a6', ac: '#5b9bff', oa: '#0e1117' },
  shape: { r: 6, rs: 4, rb: 4, rc: 3 }, head: { tt: 'none', ls: '0', w: 600 }, btn: 'accent' };
U.UITHEME_ORDER = ['base', 'mag', 'bcast', 'game', 'pro', 'fotmob', 'fmapp', 'figma', 'framer', 'lambo', 'spacex', 'nike', 'apple', 'paper', 'wire', 'tile'];
U.STRUCTS = [['theme', '테마 기본'], ['box', '상자'], ['line', '줄 구분'], ['wire', '테두리만'], ['flat', '면 (선 없음)']];
U.structNow = () => { const v = C.cfg.struct; return v && v !== 'theme' ? v : (U.UITHEMES[U.themeKey()].st || 'box'); };

// ---------- 색 계산 ----------
const hex = c => { c = String(c || '').trim(); if (/^#[0-9a-f]{3}$/i.test(c)) c = '#' + c.slice(1).split('').map(x => x + x).join(''); return /^#[0-9a-f]{6}$/i.test(c) ? c.toLowerCase() : null; };
const rgb = c => { c = hex(c); return c ? [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)) : [0, 0, 0]; };
const lum = c => { const [r, g, b] = rgb(c).map(v => { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * r + .7152 * g + .0722 * b; };
const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
U.colorLum = lum;
// 배경 하나로 상자·선·글자 색을 만든다 (밝은 배경이면 어두운 글자)
function fromBg(bg) {
  const L = lum(bg) > .45;
  return L ? { bg, p1: mix(bg, '#ffffff', .7), p2: mix(bg, '#000000', .04), p3: mix(bg, '#000000', .09), ln: mix(bg, '#000000', .14), fg: '#14171d', mu: mix(bg, '#000000', .58), light: 1 }
    : { bg, p1: mix(bg, '#ffffff', .055), p2: mix(bg, '#ffffff', .09), p3: mix(bg, '#ffffff', .13), ln: mix(bg, '#ffffff', .16), fg: '#eef1f5', mu: mix(bg, '#ffffff', .52), light: 0 };
}
U.themeMode = () => { const m = C.cfg.mode || 'dark'; return m === 'auto' ? (G.matchMedia && G.matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark') : m; };
U.themeKey = () => U.UITHEMES[C.cfg.theme] ? C.cfg.theme : 'base';
// 지금 테마·모드에서 쓰는 색 (직접 고른 색 포함)
U.themeColors = function (tk, md) {
  tk = tk || U.themeKey(); md = md || U.themeMode(); const T = U.UITHEMES[tk], B = Object.assign({}, T[md] || T.dark || T.light);
  const cu = ((C.cfg.tc || {})[tk + ':' + md]) || {};
  if (hex(cu.bg)) Object.assign(B, fromBg(hex(cu.bg)), { hero: B.hero && /gradient/.test(B.hero) ? B.hero : null });
  if (hex(cu.ac)) { B.ac = hex(cu.ac); B.oa = lum(B.ac) > .4 ? '#111111' : '#ffffff'; }
  B.light = B.light != null ? B.light : (lum(B.bg) > .45 ? 1 : 0);
  return B;
};

// ---------- 적용 ----------
let enLoaded = '';
U.themeApply = function () {
  const de = document.documentElement, cfg = C.cfg, tk = U.themeKey(), T = U.UITHEMES[tk], md = U.themeMode(), K = U.themeColors(tk, md);
  de.dataset.theme = tk; de.dataset.mode = K.light ? 'light' : 'dark'; de.dataset.skin = 'base'; de.dataset.struct = U.structNow();
  de.toggleAttribute('data-sharp', !!T.shape.sharp); de.dataset.btn = T.btn; de.dataset.lblstyle = T.lbl || '';
  const st = de.style, set = (k, v) => v == null || v === '' ? st.removeProperty(k) : st.setProperty(k, v);
  set('--bg', K.bg); set('--panel', K.p1); set('--panel2', K.p2); set('--panel3', K.p3); set('--line', K.ln); set('--fg', K.fg); set('--mute', K.mu);
  set('--dim', mix(K.mu, K.bg, .35)); set('--gold', K.ac); set('--gold2', mix(K.ac, K.light ? '#000000' : '#000000', .3)); set('--on-gold', K.oa);
  set('--good', K.good || null); set('--bad', K.bad || null);
  set('--hero-bg', K.hero || null); set('--hero-fg', K.hero ? (/gradient/.test(K.hero) ? (K.light ? '#111111' : '#ffffff') : (lum(K.hero) > .45 ? '#111111' : '#ffffff')) : null);
  de.toggleAttribute('data-hero', !!K.hero); { const hf = K.hero ? (/gradient/.test(K.hero) ? (K.light ? '#111111' : '#ffffff') : (lum(K.hero) > .45 ? '#111111' : '#ffffff')) : null; set('--hero-on', hf ? (hf === '#ffffff' ? '#111111' : '#ffffff') : null); }
  set('--r', T.shape.r + 'px'); set('--r-sm', T.shape.rs + 'px'); set('--r-btn', T.shape.rb + 'px'); set('--r-chip', T.shape.rc + 'px');
  set('--h-tt', T.head.tt); set('--h-ls', T.head.ls); set('--h-w', String(T.head.w));
  { const m = document.querySelector('meta[name=theme-color]'); if (m) m.content = K.bg; }
  // 글꼴: 한글 · 영문 본문 · 영문 제목 (영문 글꼴에 한글이 없으면 한글 글꼴로 넘어간다)
  const KR = U.KR_FONTS[cfg.font] || U.KR_FONTS.pretendard;
  const eb = cfg.fontEn && cfg.fontEn !== 'theme' ? cfg.fontEn : T.en[0], eh = cfg.fontHd && cfg.fontHd !== 'theme' ? cfg.fontHd : T.en[1];
  const fam = k => (U.EN_FONTS[k] || U.EN_FONTS.kr)[1];
  const body = (fam(eb) ? fam(eb) + ',' : '') + KR + ',' + KR_FB, head = (fam(eh) ? fam(eh) + ',' : '') + KR + ',' + KR_FB;
  set('--font-body', body); set('--font-head', head);
  set('--font-brand', fam(eh) ? head : "'Barlow Condensed','Arial Narrow'," + KR + ',' + KR_FB);
  set('--font-lbl', T.lbl === 'mono' && !(cfg.fontEn && cfg.fontEn !== 'theme') ? "'JetBrains Mono'," + KR + ',' + KR_FB : null);
  de.dataset.font = cfg.font || 'pretendard'; if (T.head.big) de.dataset.hbig = '1'; else delete de.dataset.hbig; // v76: 빈 값도 [data-hbig]에 걸려 모든 테마의 상자 제목이 커지던 문제
  const need = [...new Set([eb, eh, T.lbl === 'mono' ? 'jet' : null].map(k => k && U.EN_FONTS[k] && U.EN_FONTS[k][2]).filter(Boolean))];
  const url = need.length ? 'https://fonts.googleapis.com/css2?' + need.map(f => 'family=' + f).join('&') + '&display=swap' : '';
  if (url !== enLoaded) { enLoaded = url; let ln = document.getElementById('enfontcss'); if (!ln) { ln = document.createElement('link'); ln.id = 'enfontcss'; ln.rel = 'stylesheet'; ln.crossOrigin = 'anonymous'; document.head.appendChild(ln); } if (url) ln.href = url; else ln.removeAttribute('href'); }
};
// 예전 스킨 → 기본 테마 + 직접 고른 색 (한 번만)
U.themeMigrate = function () {
  const cfg = C.cfg; if (cfg.theme || !cfg.skin || cfg.skin === 'base') return false;
  const S = (U.SKINS || []).find(x => x[0] === cfg.skin); cfg.theme = 'base';
  if (S) { cfg.tc = cfg.tc || {}; cfg.tc['base:dark'] = { ac: S[3], bg: S[2] && S[2] !== '#13161c' ? mix(S[2], '#000000', .35) : null }; }
  cfg.skin = 'base'; return true;
};

// ---------- 설정 화면 조각 ----------
const ACP = ['#f2c14e', '#ffc000', '#ff6b35', '#e5484d', '#ff5fa2', '#a77bff', '#5b8cff', '#0099ff', '#2fbf71', '#4fd1c5', '#ffffff', '#111111'];
const BGP = { dark: ['#000000', '#0b0d11', '#0f1727', '#0d1913', '#141021', '#1a1012', '#1b130c', '#1a1a1a'], light: ['#ffffff', '#f5f5f7', '#f3f4f7', '#eef2f8', '#f4f7f2', '#f7f3ec', '#f6f0f4', '#f0f0fa'] };
U.themePicker = function (save) {
  const cur = U.themeKey(), md = U.themeMode();
  return h('div', { class: 'thgrid', role: 'radiogroup' }, ...U.UITHEME_ORDER.map(k => { const T = U.UITHEMES[k], K = U.themeColors(k, md), fH = (U.EN_FONTS[T.en[1]] || [])[1];
    return h('button', { class: 'thcard' + (k === cur ? ' on' : ''), role: 'radio', 'aria-checked': k === cur ? 'true' : 'false', onclick: () => { C.cfg.theme = k; save(); } },
      h('div', { class: 'thprev', style: { background: K.bg, color: K.fg, borderRadius: Math.min(12, T.shape.r) + 'px' } },
        h('div', { class: 'thp1', style: { background: K.hero && !/gradient/.test(K.hero) ? K.hero : K.hero || K.p1, borderColor: K.ln, borderRadius: Math.min(10, T.shape.r) + 'px' } },
          h('b', { style: { fontFamily: fH ? fH + ',sans-serif' : 'inherit', textTransform: T.head.tt, letterSpacing: T.head.ls, fontWeight: T.head.w, color: K.hero && /gradient/.test(K.hero) ? '#fff' : 'inherit' } }, 'Legend'),
          h('i', { style: { background: K.ac } })),
        h('span', { class: 'thbtn', style: { background: T.btn === 'ghost' ? 'transparent' : T.btn === 'accent' ? K.ac : K.fg, color: T.btn === 'ghost' ? K.fg : T.btn === 'accent' ? K.oa : K.bg, border: T.btn === 'ghost' ? '1px solid ' + K.fg : '0', borderRadius: Math.min(20, T.shape.rb) + 'px' } }, '다음 경기')),
      h('div', { class: 'thn' }, h('b', null, T.n), h('small', { class: 'mute' }, T.d))); }));
};
U.themeColorRows = function (save, row) {
  const tk = U.themeKey(), md = U.themeMode(), T = U.UITHEMES[tk], key = tk + ':' + md, tc = C.cfg.tc = C.cfg.tc || {}, cu = tc[key] = tc[key] || {}, base = (T[md] || T.dark), K = U.themeColors(tk, md);
  const put = (f, v) => { if (v) cu[f] = v; else delete cu[f]; if (!cu.ac && !cu.bg) delete tc[key]; save(); };
  const pick = (f, def, presets) => h('div', { class: 'colpick' },
    h('label', { class: 'colsw', title: '직접 고르기' }, h('input', { type: 'color', value: hex(cu[f]) || hex(f === 'ac' ? K.ac : K.bg) || '#000000', onchange: e => put(f, e.target.value) }), h('i', { style: { background: f === 'ac' ? K.ac : K.bg } })),
    ...presets.map(c => h('button', { class: 'colp' + (hex(cu[f]) === c ? ' on' : ''), style: { background: c }, title: c, onclick: () => put(f, c) })),
    h('button', { class: 'btn ghost sm', disabled: !cu[f], onclick: () => put(f, null) }, `기본값 (${def})`));
  return [
    row('강조색', `버튼·선택 표시·진행 막대에 쓰는 색. ${T.n} ${md === 'light' ? '라이트' : '다크'} 모드에만 기억합니다`, pick('ac', base.ac, ACP)),
    row('배경색', '화면 바탕 색. 상자·선·글자 색은 배경에 맞춰 자동으로 맞춥니다', pick('bg', base.bg, BGP[md] || BGP.dark))];
};
U.fontRows = function (save, row, seg) {
  const cfg = C.cfg, T = U.UITHEMES[U.themeKey()];
  const opts = Object.keys(U.EN_FONTS).filter(k => k !== 'kr');
  const sel = (id, f, def) => h('select', { id, onchange: e => { cfg[f] = e.target.value; save(); } },
    h('option', { value: 'theme', selected: !cfg[f] || cfg[f] === 'theme' }, `테마 기본 (${U.EN_FONTS[def][0]})`),
    h('option', { value: 'kr', selected: cfg[f] === 'kr' }, '한글 글꼴 그대로'),
    ...opts.map(k => h('option', { value: k, selected: cfg[f] === k }, U.EN_FONTS[k][0])));
  return [
    row('한글 글꼴', '한글과, 영문 글꼴이 \'한글 글꼴 그대로\'일 때의 영문·숫자', seg('font', cfg.font || 'pretendard', U.FONTS.map(([k, l]) => [k, l]), v => { cfg.font = v; save(); })),
    row('영문 본문 글꼴', '선수·팀 이름, 표, 버튼 같은 작은 글씨의 영문·숫자', sel('fontEn', 'fontEn', T.en[0])),
    row('영문 제목 글꼴', '화면 제목·상자 제목·OVR·점수 같은 큰 글씨의 영문·숫자', sel('fontHd', 'fontHd', T.en[1])),
    h('div', { class: 'fontprev' }, h('div', { class: 'fph' }, 'Road to Legend 2027/28 · 손흥민 92'), h('div', { class: 'fpb' }, 'Tottenham Hotspur · 프리미어리그 31R / 38 · 평점 8.24'))];
};
})(window);
