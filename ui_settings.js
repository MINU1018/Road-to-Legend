// 터치라인 커리어 — 설정 화면: 표시·난이도·진행·로고 팩·저장 관리
(function (G) {
'use strict';
const C = G.TC, U = G.TCUI;
const { h, svg, toast } = U;

U.SKINS = [['base', '차콜', '#13161c', '#f2c14e'], ['navy', '미드나이트', '#111a2b', '#f2c14e'], ['pitch', '피치 그린', '#0f1c16', '#7ee2a8'], ['royal', '로열 퍼플', '#171226', '#c9a7ff'], ['red', '레드', '#1c1214', '#ff7a6b'], ['ice', '아이스 블루', '#0f1a22', '#7fd3ff'], ['oled', 'OLED 블랙', '#0a0a0a', '#f2c14e'], ['ember', '엠버', '#1b130c', '#ff9f43'], ['teal', '틸', '#0c1918', '#4fd1c5'], ['rose', '로즈', '#1b1117', '#ff8fb7'], ['slate', '슬레이트', '#141821', '#9fb4d9'], ['gold', '레전드 골드', '#17130a', '#e8c26a'], ['mint', '민트', '#0e1a16', '#9af0c8']]; // v61: 스킨 추가
U.FONTS = [['pretendard', 'Pretendard', 'https://cdnjs.cloudflare.com/ajax/libs/pretendard/1.3.9/variable/pretendardvariable-dynamic-subset.min.css'],
  ['suit', 'SUIT', 'https://cdn.jsdelivr.net/gh/sun-typeface/SUIT@2/fonts/variable/woff2/SUIT-Variable.css'],
  ['wanted', 'Wanted Sans', 'https://cdn.jsdelivr.net/gh/wanteddev/wanted-sans@v1.0.3/packages/wanted-sans/fonts/webfonts/variable/split/WantedSansVariable.min.css'],
  ['plex', '예전 글꼴', 'https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+KR:wght@400;500;600;700&display=swap']];
U.applyCfg = function () {
  const de = document.documentElement;
  if (U.themeMigrate && U.themeMigrate()) U.kvSet('cfg', JSON.stringify(C.cfg)); // v72: 예전 스킨 → 기본 테마 + 직접 고른 색
  if (U.themeApply) U.themeApply(); // v72: 테마 · 라이트/다크 · 직접 고른 색 · 글꼴 3칸
  de.style.zoom = C.cfg.uiScale && C.cfg.uiScale !== 100 ? C.cfg.uiScale / 100 : ''; // v58: 화면 크기
  // v67: 한글 글꼴 (영문 글꼴은 테마가 불러온다) · 글자 크기
  { const F = U.FONTS.find(x => x[0] === (C.cfg.font || 'pretendard')) || U.FONTS[0]; const ln = document.getElementById('fontcss'); if (ln && F[2] && ln.getAttribute('href') !== F[2]) ln.setAttribute('href', F[2]); }
  de.style.setProperty('--fs', String((C.cfg.fs || 100) / 100));
  de.classList.toggle('nohint', C.cfg.hint === false);
  document.documentElement.classList.toggle('reduce', C.cfg.anim === 'reduced');
  U.st.speed = U.normSpeed(C.cfg.simSpeed);
};
async function saveCfg() { await U.kvSet('cfg', JSON.stringify(C.cfg)); U.applyCfg(); }
async function saveLogos() { await U.kvSet('logos', JSON.stringify(C.logos.map)); C.logos.n = Object.keys(C.logos.map).length; }
U.loadSettings = async function () {
  try { const t = await U.kvGet('cfg'); C.setCfg(t ? JSON.parse(t) : null); } catch (e) { C.setCfg(null); }
  try { const t = await U.kvGet('logos'); C.logos.map = t ? JSON.parse(t) : {}; C.logos.n = Object.keys(C.logos.map).length; } catch (e) { C.logos.map = {}; }
  U.applyCfg();
};

// ---------- 공통 컨트롤 ----------
function seg(id, value, opts, onch) {
  const el = h('div', { class: 'seg', role: 'radiogroup', id });
  opts.forEach(([k, l]) => el.append(h('button', { class: value === k ? 'on' : '', role: 'radio', 'aria-checked': value === k ? 'true' : 'false', onclick: e => { el.querySelectorAll('button').forEach(b => { b.classList.toggle('on', b === e.currentTarget); b.setAttribute('aria-checked', b === e.currentTarget ? 'true' : 'false'); }); onch(k); } }, l)));
  return el;
}
function toggle(id, value, onch) {
  const b = h('button', { id, class: 'tgl' + (value ? ' on' : ''), role: 'switch', 'aria-checked': value ? 'true' : 'false', onclick: () => { value = !value; b.classList.toggle('on', value); b.setAttribute('aria-checked', value ? 'true' : 'false'); onch(value); } }, h('i'));
  return b;
}
// v58: 예전 커리어 모드 전용 설정은 그 저장을 열었을 때만
const legacyRow = (...a) => { const S0 = U.S(); return S0 && !S0.wc && S0.mode !== 'world' ? row(...a) : null; };
function row(label, hint, ctrl) {
  return h('div', { class: 'srow' }, h('div', { style: { minWidth: 0 } }, h('div', { style: { fontWeight: 600 } }, label), hint ? h('div', { class: 'mute', style: { fontSize: '12px' } }, hint) : null), ctrl);
}
function card(title, sub, ...rows) { return h('div', { class: 'sec' }, h('h3', null, title), sub ? h('div', { class: 'sub' }, sub) : null, h('div', { class: 'in', style: { display: 'grid', gap: '2px' } }, ...rows)); }

// v76: - 숫자 + 조절기 (기본값으로 되돌리기 포함)
U.stepper = function (v0, lo, hi, st, on, unit) { let v = v0; unit = unit == null ? '%' : unit;
  const val = h('b', { class: 'stpv' }, v + unit), set = x => { x = Math.max(lo, Math.min(hi, Math.round(x / st) * st)); if (x === v) return; v = x; val.textContent = v + unit; on(v); };
  return h('div', { class: 'stepper' }, h('button', { class: 'btn sm ghost', 'aria-label': '줄이기', onclick: () => set(v - st) }, '−'), val, h('button', { class: 'btn sm ghost', 'aria-label': '키우기', onclick: () => set(v + st) }, '+'), h('button', { class: 'btn sm ghost stp0', onclick: () => set(100) }, '기본')); };
U.viewSettings = function () {
  const cfg = C.cfg;
  const root = h('div', { class: 'wrap prof screen' });
  root.append(h('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '10px' } }, h('h2', { style: { fontSize: '24px' } }, '설정'), h('button', { class: 'btn ghost sm', onclick: () => U.back() }, '← 돌아가기')));
  // v72: 탭으로 나눔 — 화면(테마·색·글꼴) · 게임(돈·밸런스·연출) · 저장 · 기타
  const TAB = { look: [], game: [], save: [], etc: [] }, add = (k, el) => { if (el) TAB[k].push(el); };
  const saveR = () => { saveCfg(); U.render(); };
  // 통화
  const sample = h('b', { class: 'num', style: { fontSize: '18px' } });
  const upd = () => { sample.textContent = `${C.fmtEUR(45e6)} · ${C.fmtWage(85000)}`; };
  const rateIn = (cur, lbl) => h('label', { style: { display: 'flex', gap: '6px', alignItems: 'center', fontSize: '13px' } }, `1€ =`, h('input', { id: 'rate' + cur, type: 'number', step: 'any', min: 0, value: cfg.rates[cur], style: { width: '100px' }, onchange: e => { const v = +e.target.value; if (v > 0) { cfg.rates[cur] = v; saveCfg(); upd(); } } }), lbl);
  upd();
  add('game', card('돈 표시', '게임 안의 금액은 유로 기준으로 계산하고, 표시할 때만 환율을 곱합니다.',
    row('통화', null, seg('cur', cfg.currency, [['KRW', '원'], ['EUR', '€'], ['USD', '$'], ['GBP', '£'], ['JPY', '¥']], v => { cfg.currency = v; saveCfg(); upd(); })),
    row('급여 단위', '계약·선수 정보·이적 기록에 표시되는 급여 (통화 설정을 따름)', seg('wage', cfg.wageMode, [['day', '일급'], ['week', '주급'], ['month', '월급'], ['year', '연봉']], v => { cfg.wageMode = v; saveCfg(); upd(); })),
    row('환율', '기본값은 대략적인 값입니다. 원하는 값으로 바꿀 수 있습니다.', h('div', { style: { display: 'grid', gap: '6px' } }, rateIn('KRW', '원'), rateIn('USD', '$'), rateIn('GBP', '£'), rateIn('JPY', '¥'))),
    row('예시', '시장 가치 4,500만 유로 · 주급 8만 5천 유로', sample)));
  // 게임 밸런스
  add('game', card('게임 밸런스', '새 시즌부터 적용됩니다.',
    row('난이도', '커리어를 시작할 때 정하며, 진행 중인 커리어에서는 바꿀 수 없습니다', h('b', null, (() => { const S0 = U.S(); return S0 && S0.diff ? ((C.DIFF[S0.diff] || {}).name || '보통') + ' (현재 커리어)' : '새 커리어 화면에서 선택'; })())),
    row('부상 빈도', null, seg('inj', cfg.injuries, [['low', '적게'], ['normal', '보통'], ['high', '많이']], v => { cfg.injuries = v; saveCfg(); })),
    legacyRow('시즌 이벤트 빈도', '프리시즌·겨울 휴식기마다 나오는 선택지 개수', seg('evf', cfg.events, [['off', '끄기'], ['low', '적게'], ['normal', '보통'], ['high', '많이']], v => { cfg.events = v; saveCfg(); })),
    legacyRow('결정적 순간 빈도', '경기 중 직접 차고 막는 장면', seg('mom', cfg.moments, [['off', '끄기'], ['low', '적게'], ['normal', '보통'], ['high', '많이']], v => { cfg.moments = v; saveCfg(); })),
    legacyRow('선택지 확률 표시', '이벤트 결과 옆에 확률(%)을 보여 줍니다', toggle('odds', cfg.showOdds, v => { cfg.showOdds = v; saveCfg(); }))));
  // 화면·연출
  add('look', card('테마', '디자인 시스템을 바탕으로 한 화면 분위기. 테마마다 라이트·다크가 있고, 색은 아래에서 바꿀 수 있습니다.',
    U.themePicker(saveR),
    row('밝기', '다크·라이트 (기기 설정 따르기)', seg('mode', cfg.mode || 'dark', [['dark', '다크'], ['light', '라이트'], ['auto', '기기 설정']], v => { cfg.mode = v; saveR(); })),
    U.STRUCTS ? row('화면 구조', '상자·구분선 모양 (색과 따로). 상자 = 둥근 상자 · 줄 구분 = 상자 없이 선만 · 테두리만 = 바탕 없는 얇은 테두리 · 면 = 선 없이 색 면만', seg('struct', cfg.struct || 'theme', U.STRUCTS, v => { cfg.struct = v; saveR(); })) : null));
  add('look', card('색', '지금 테마의 지금 모드에만 기억합니다. 다른 테마·모드는 각자 따로입니다.', ...U.themeColorRows(saveR, row)));
  add('look', card('글꼴·글자', '영문 글꼴에 한글이 없으면 한글은 한글 글꼴로 나옵니다.',
    ...U.fontRows(saveR, row, seg),
    row('글자 크기', '글자만 키우거나 줄입니다 (상자 크기는 그대로) · 5%씩', U.stepper(cfg.fs || 100, 80, 140, 5, v => { cfg.fs = v; saveCfg(); U.render(); })), // v76: - / +
    row('화면 배율', '글자와 상자를 함께 키우거나 줄입니다 · 5%씩', U.stepper(cfg.uiScale || 100, 75, 140, 5, v => { cfg.uiScale = v; saveCfg(); })),
    (() => { const out = h('pre', { style: { margin: '6px 0 0', whiteSpace: 'pre-wrap', fontSize: '11px', color: 'var(--mute)', display: 'none' } }); // v81.4: 기기에서 화면 폭이 어긋날 때 원인 확인
      return h('div', null, row('화면 폭 점검', '좌우 여백이 어긋나거나 화면이 잘릴 때 눌러 결과를 캡처해 보내 주세요', h('button', { class: 'btn sm ghost', onclick: () => { out.textContent = U.widthDiag ? U.widthDiag() : ''; out.style.display = ''; } }, '점검')), out); })(),
    row('긴 설명 줄이기', '긴 안내 문구를 한 줄로 줄이고, 누르면 펼칩니다', toggle('hint', cfg.hint !== false, v => { cfg.hint = v; saveCfg(); U.render(); }))));
  add('look', card('움직임', null,
    row('애니메이션', '줄이면 화면 전환·숫자 카운트 연출이 빨라집니다', seg('anim', cfg.anim, [['full', '전체'], ['reduced', '줄이기']], v => { cfg.anim = v; saveCfg(); })),
    row('꽃가루 효과', null, toggle('conf', cfg.confetti, v => { cfg.confetti = v; saveCfg(); }))));
  add('game', card('연출·진행', null,
    row('우승·수상 연출', '끄면 시즌 결산 화면에 목록으로만 보입니다', toggle('cer', cfg.ceremonies, v => { cfg.ceremonies = v; saveCfg(); })),
    row('큰 행사 멈춤·배너', "'다음 경기'로 진행할 때 이적시장 개장·마감, 내 리그·팔로우한 리그의 개막·최종 라운드, 내 대회·팔로우한 대회의 개막·결승 전날 멈추고 배너를 띄웁니다", toggle('bigBan', cfg.bigBan !== false, v => { cfg.bigBan = v; saveCfg(); })),
    row('결승 하이라이트 자동 재생', '위 대회의 결승이 끝나면 경기 상세와 골 장면 모아보기를 바로 엽니다', toggle('bigFinal', cfg.bigFinal !== false, v => { cfg.bigFinal = v; saveCfg(); }))));
  add('etc', logoCard());
  // v79: 자동 저장 빈도 · 지금 저장
  add('save', card('자동 저장', '기기(브라우저)에 저장하는 빈도. 세계 데이터는 조각으로 나눠 바뀐 부분만 씁니다.',
    row('빈도', '자주 = 단계·경기일마다 (진행 중에는 8초에 한 번까지) · 7일마다 = 게임 안 날짜로 7일마다, 이적·계약·시즌 전환 같은 큰 일은 바로 · 수동 = 아래 \'지금 저장\'을 누를 때만 (앱이 꺼지면 마지막 저장 뒤 진행은 사라집니다)',
      seg('autosave', cfg.autosave || 'often', [['often', '자주'], ['week', '7일마다'], ['manual', '수동']], v => { cfg.autosave = v; saveCfg(); })),
    row('지금 저장', U.saveDirty && U.saveDirty() ? '저장하지 않은 진행이 있습니다' : '마지막 진행까지 저장돼 있습니다', h('button', { class: 'btn sm', onclick: async () => { const t = toast('저장 중…', 20000); await U.saveNow(); if (t && t.remove) t.remove(); toast('저장했습니다.'); U.render(); } }, '지금 저장'))));
  add('save', saveCard());
  if (U.aiSettingsCard) add('etc', U.aiSettingsCard()); // v65
  if (U.cloud) add('save', cloudCard());
  if (U.keyHelp) add('etc', card('PC 단축키', 'Space 다음 경기 · ←/→ 달력 달 넘기기 · T 이적 센터 · C 선수 카드 · M 알림 · P 내 프로필 · B 데이터센터 · Esc 닫기 · ? 도움말. 장면 팝업에서는 ←/→로 이전·다음 장면, Space로 다시 보기.', h('div', null, h('button', { class: 'btn ghost sm', onclick: () => U.keyHelp() }, '단축키 모두 보기'))));
  if (U.boxesReset) { const bs = U.boxesState();
    add('etc', card('화면 상자 · 홈 위젯', '상자 머리의 ▾로 접고 폅니다. 커리어 홈은 오른쪽 위 ⚙ 위젯에서 켜고 끄기·순서·칸·세부 옵션을 고릅니다 (v76). 이 브라우저에 기억합니다.', h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } },
      h('button', { class: 'btn ghost sm', onclick: () => { U.boxesReset('fold'); toast('접은 상자를 모두 펼쳤습니다.'); } }, `접은 상자 모두 펼치기 (${bs.folds})`),
      U.widgetSettings ? h('button', { class: 'btn ghost sm', onclick: () => U.widgetSettings() }, '커리어 홈 위젯 편집') : null,
      U.widgetsReset ? h('button', { class: 'btn ghost sm', onclick: () => { U.widgetsReset(); toast('커리어 홈 위젯을 처음 배치로 되돌렸습니다.'); } }, '위젯 처음 배치로') : null))); }
  add('etc', h('div', { style: { display: 'flex', justifyContent: 'flex-end' } }, h('button', { class: 'btn ghost sm', onclick: async () => { C.setCfg(null); await saveCfg(); toast('설정을 기본값으로 되돌렸습니다.'); U.render(); } }, '설정 기본값으로')));
  const TABS = [['look', '화면'], ['game', '게임'], ['save', '저장'], ['etc', '기타']], cur = TAB[U.st.setTab] ? U.st.setTab : 'look';
  root.append(h('div', { class: 'stabs', role: 'tablist' }, ...TABS.map(([k, l]) => h('button', { class: k === cur ? 'on' : '', role: 'tab', 'aria-selected': k === cur ? 'true' : 'false', onclick: () => { U.st.setTab = k; U.render(); } }, l))));
  root.append(...TAB[cur]);
  return root;
};

// ---------- 로고 팩 ----------
let JSZipP = null;
function loadJSZip() {
  if (G.JSZip) return Promise.resolve(G.JSZip);
  if (!JSZipP) JSZipP = new Promise((res, rej) => { const s = document.createElement('script'); s.src = 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js'; s.onload = () => res(G.JSZip); s.onerror = () => { JSZipP = null; rej(new Error('jszip')); }; document.head.append(s); });
  return JSZipP;
}
async function collectFiles(fileList, status) {
  const out = [];
  for (const f of fileList) {
    const path = f.webkitRelativePath || f.name;
    if (/\.zip$/i.test(f.name)) {
      status('ZIP 압축을 푸는 중…');
      const JSZip = await loadJSZip();
      const zip = await JSZip.loadAsync(f);
      const ents = Object.values(zip.files).filter(e => !e.dir && /\.(png|webp|jpe?g|svg)$/i.test(e.name));
      // 같은 로고의 여러 크기가 있으면 256 → 700 → 기타 순으로 하나만
      const pickSize = n => /256x256/.test(n) ? 3 : /700x700|512/.test(n) ? 2 : /64x64/.test(n) ? 0 : 1;
      const byBase = {};
      for (const e of ents) { const base = e.name.replace(/^.*\//, '').replace(/\.[0-9a-f]{6,10}(?=\.\w+$)/i, ''); const dir = e.name.replace(/\/[^/]*$/, '').replace(/\/?\d+x\d+$/, ''); const k = dir + '/' + base; if (!byBase[k] || pickSize(e.name) > pickSize(byBase[k].name)) byBase[k] = e; }
      for (const e of Object.values(byBase)) out.push({ path: e.name.replace(/\/\d+x\d+\//, '/'), get: async () => new Blob([await e.async('uint8array')], { type: /svg$/i.test(e.name) ? 'image/svg+xml' : 'image/png' }) });
    } else if (/\.(png|webp|jpe?g|svg)$/i.test(f.name)) out.push({ path, get: async () => f });
  }
  return out;
}
async function importLogos(fileList, statusEl) {
  const status = t => { statusEl.textContent = t; };
  try {
    const files = await collectFiles(fileList, status);
    if (!files.length) { status('이미지 파일을 찾지 못했습니다. PNG·SVG 또는 ZIP을 선택하세요.'); return; }
    const S = U.S(); const w = S ? S.w : C.buildWorld();
    const r = C.logos.match(w, files);
    const keys = Object.keys(r.got); let n = 0;
    for (const k of keys) { try { C.logos.map[k] = await C.logos.shrink(await r.got[k].get()); n++; if (n % 20 === 0) status(`변환 중… ${n}/${keys.length}`); } catch (e) { } }
    await saveLogos();
    const clubs = keys.filter(k => !k.startsWith('NAT_')).length, nats = keys.length - clubs;
    status(`구단 ${clubs}곳 · 국가대표 ${nats}곳 로고를 적용했습니다.${r.unmatched.length ? ` 매칭되지 않은 파일 ${r.unmatched.length}개.` : ''}`);
    toast(`로고 ${n}개 적용`);
    U.lastUnmatched = r.unmatched.slice(0, 60);
    U.render();
  } catch (e) { status(e.message === 'jszip' ? 'ZIP을 여는 도구를 불러오지 못했습니다. 압축을 풀고 PNG를 직접 선택하세요.' : '로고를 불러오지 못했습니다: ' + e.message); }
}
function logoCard() {
  const S = U.S(); const w = S ? S.w : null;
  const total = C.logos.n || 0;
  const nClub = Object.keys(C.logos.map).filter(k => !k.startsWith('NAT_')).length;
  const pk = Object.keys(C.logos.pack || {}), pkN = pk.filter(k => k.startsWith('NAT_')).length;
  const status = h('div', { class: 'mute', style: { fontSize: '13px' }, role: 'status' }, `내장 로고 팩: 구단 ${pk.length - pkN}곳 · 국가대표 ${pkN}곳` + (total ? ` · 직접 추가한 로고: 구단 ${nClub}곳 · 국가대표 ${total - nClub}곳 (내장보다 우선)` : ''));
  const fin = h('input', { id: 'logoFiles', type: 'file', multiple: true, accept: '.png,.svg,.webp,.jpg,.jpeg,.zip', style: { display: 'none' }, onchange: e => importLogos([...e.target.files], status) });
  const din = h('input', { id: 'logoDir', type: 'file', webkitdirectory: true, multiple: true, style: { display: 'none' }, onchange: e => importLogos([...e.target.files], status) });
  const drop = h('div', { class: 'drop ldrop', ondragover: e => { e.preventDefault(); drop.classList.add('on'); }, ondragleave: () => drop.classList.remove('on'), ondrop: e => { e.preventDefault(); drop.classList.remove('on'); importLogos([...e.dataTransfer.files], status); } },
    h('b', null, '로고 파일이나 ZIP을 여기에 끌어 놓으세요'),
    h('span', { class: 'mute', style: { fontSize: '12px' } }, '파일 이름(예: arsenal.png, south-korea-national-team.png)으로 구단과 국가대표를 자동으로 찾습니다'),
    h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', justifyContent: 'center' } }, h('button', { class: 'btn sm', onclick: () => fin.click() }, '파일·ZIP 선택'), h('button', { class: 'btn ghost sm', onclick: () => din.click() }, '폴더 선택')), fin, din);
  // 개별 지정
  const q = h('input', { id: 'logoQ', placeholder: '구단·국가 검색 (예: 첼시, 대한민국)', style: { width: '100%' } });
  const list = h('div', { style: { display: 'grid', gap: '4px', maxHeight: '260px', overflowY: 'auto' } });
  const one = h('input', { type: 'file', accept: 'image/*', style: { display: 'none' } });
  let target = null;
  one.addEventListener('change', async e => { const f = e.target.files[0]; if (!f || !target) return; C.logos.map[target] = await C.logos.shrink(f); await saveLogos(); toast('로고를 지정했습니다.'); draw(); one.value = ''; });
  const draw = () => {
    list.innerHTML = '';
    const t = q.value.trim(); if (!t) return;
    const items = [];
    if (w) for (const id in w.clubs) { const c = w.clubs[id]; if (c.name.includes(t) || c.en.toLowerCase().includes(t.toLowerCase())) items.push([id, c.name, U.crest(c, 22)]); }
    for (const code in C.logos.NAT_EN) { const nm = C.natName(code); if (nm.includes(t) || C.logos.NAT_EN[code].includes(t.toLowerCase())) items.push(['NAT_' + code, nm + ' 대표팀', U.natCrest(code, 22)]); }
    items.slice(0, 30).forEach(([k, nm, ic]) => list.append(h('div', { style: { display: 'grid', gridTemplateColumns: '28px minmax(0,1fr) auto auto', gap: '8px', alignItems: 'center', padding: '6px 4px', borderTop: '1px solid var(--line)' } }, ic, h('span', null, nm), h('button', { class: 'btn ghost sm', onclick: () => { target = k; one.click(); } }, '이미지 지정'), C.logos.map[k] ? h('button', { class: 'btn ghost sm', onclick: async () => { delete C.logos.map[k]; await saveLogos(); draw(); } }, '삭제') : h('span'))));
    if (!items.length) list.append(h('div', { class: 'mute', style: { padding: '8px' } }, '검색 결과가 없습니다.'));
  };
  q.addEventListener('input', draw);
  const un = U.lastUnmatched && U.lastUnmatched.length ? h('details', null, h('summary', { class: 'mute', style: { cursor: 'pointer', fontSize: '12px' } }, `매칭되지 않은 파일 ${U.lastUnmatched.length}개 보기`), h('div', { class: 'mute', style: { fontSize: '12px', wordBreak: 'break-all' } }, U.lastUnmatched.join(', '))) : null;
  return card('구단·국가대표 로고', null,
    h('div', { class: 'mute', style: { fontSize: '13px', display: 'grid', gap: '4px', marginBottom: '6px' } },
      h('span', null, '주요 리그 로고는 게임에 내장되어 있습니다. 로고가 없는 구단은 구단 색으로 그린 엠블럼이 보이고, 아래에서 직접 추가하면 이 브라우저에 저장됩니다.'),
      h('span', null, '1. football-logos.cc 또는 footylogos.com에서 리그·국가대표 로고를 PNG나 ZIP으로 내려받습니다.'),
      h('span', null, '2. 아래에 파일·ZIP·폴더를 통째로 넣습니다. 이름이 애매한 구단은 아래 검색으로 하나씩 지정할 수 있습니다.')),
    drop, status, un,
    h('div', { class: 'lbl', style: { marginTop: '10px' } }, '하나씩 지정'), q, list, one,
    total ? h('div', { style: { display: 'flex', justifyContent: 'flex-end', marginTop: '8px' } }, h('button', { class: 'btn ghost sm', onclick: async () => { C.logos.map = {}; await saveLogos(); toast('로고를 모두 지웠습니다.'); U.render(); } }, '로고 모두 지우기')) : null);
}

// ---------- 저장 관리 ----------
function saveCard() {
  const S = U.S();
  const confirmBox = h('div');
  const ask = (msg, fn) => { confirmBox.innerHTML = ''; confirmBox.append(h('div', { class: 'result', style: { borderLeft: '3px solid var(--bad)' } }, h('b', null, msg), h('div', { style: { display: 'flex', gap: '8px' } }, h('button', { class: 'btn sm', style: { background: 'var(--bad)', color: '#fff' }, onclick: async () => { confirmBox.innerHTML = ''; await fn(); } }, '확인'), h('button', { class: 'btn ghost sm', onclick: () => { confirmBox.innerHTML = ''; } }, '취소')))); };
  const fin = saveInput(f => ask(`${f.name} (${fmtSz(f.size)}) 파일을 불러옵니다. 지금 커리어는 덮어씁니다.`, () => loadFile(f)));
  return card('저장 관리', '커리어는 단계가 바뀔 때마다 이 브라우저에 자동 저장됩니다. 다른 기기·브라우저로 옮기려면 저장 파일로 내보낸 뒤 불러오세요.',
    h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginBottom: '8px' } },
      h('button', { class: 'btn sm', disabled: S ? null : true, onclick: () => U.exportSave() }, '저장 파일 내보내기 (.json)'),
      h('button', { class: 'btn ghost sm', disabled: S ? null : true, title: '같은 내용을 gzip으로 압축 (보통 3분의 1 크기). 불러오기에서 그대로 열 수 있습니다', onclick: () => U.exportSave(null, true) }, '압축 파일로 내보내기 (.json.gz)'),
      h('button', { class: 'btn ghost sm', onclick: () => fin.click() }, '저장 파일 불러오기')),
    fin, confirmBox,
    h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap', marginTop: '8px' } },
      h('button', { class: 'btn ghost sm', disabled: S ? null : true, onclick: () => ask('진행 중인 커리어를 삭제합니다. 되돌릴 수 없습니다.', async () => { await U.clearSave(); toast('커리어를 삭제했습니다.'); }) }, '커리어 삭제'),
      h('button', { class: 'btn ghost sm', onclick: () => ask('명예의 전당 기록을 모두 지웁니다.', async () => { U.hof = []; await U.kvSet('hof', '[]'); toast('명예의 전당을 비웠습니다.'); }) }, '명예의 전당 비우기')));
}
// ---------- 클라우드 저장 (Supabase) ----------
const fmtAt = t => { if (!t) return '-'; const d = new Date(t); return `${d.getFullYear()}.${d.getMonth() + 1}.${d.getDate()} ${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`; };
const fmtSz = b => b > 1e6 ? (b / 1e6).toFixed(1) + 'MB' : Math.max(1, Math.round(b / 1e3)) + 'KB';
U.cloudSlotsBox = function (onDone) {
  const CL = U.cloud, S = U.S(), box = h('div', { class: 'cslots' }, h('div', { class: 'mute' }, '목록을 불러오는 중…'));
  const names = Object.assign(Object.fromEntries(CL.SLOTS.map((k, i) => [k, `슬롯 ${i + 1}`])), { auto: '자동 저장 (시즌 끝)' });
  const draw = L => {
    box.replaceChildren(...[...CL.SLOTS, CL.AUTO].map(k => {
      const m = L[k];
      return h('div', { class: 'cslot' },
        h('div', { class: 'cslt' }, h('b', null, names[k]), m ? h('span', null, `${m.name}${m.age ? ` · ${m.age}세` : ''}${m.club ? ` · ${m.club}` : ''} · ${m.season}`) : h('span', { class: 'mute' }, '비어 있음'), m ? h('small', { class: 'mute' }, `${fmtAt(m.at)} · ${fmtSz(m.size || 0)}${m.raw ? ` (압축 전 ${fmtSz(m.raw)})` : ''}${m.parts ? ` · ${m.parts}조각` : ''}`) : null),
        h('div', { class: 'csltb' },
          k !== CL.AUTO ? h('button', { class: 'btn sm', disabled: S ? null : true, onclick: async e => { if (m && !confirm(`${names[k]}에 덮어씁니다.`)) return; const bt = e.target; bt.disabled = true; bt.textContent = '저장 중…'; try { await CL.save(U.S(), k, t => { bt.textContent = t + '…'; }); toast('클라우드에 저장했습니다.'); draw(await CL.slots()); } catch (er) { toast(er.message); e.target.disabled = false; e.target.textContent = '여기에 저장'; } } }, '여기에 저장') : null,
          m ? h('button', { class: 'btn ghost sm', onclick: () => { if (U.S() && U.S().phase !== 'retired' && !confirm('진행 중인 커리어를 덮어씁니다.')) return; if (onDone) onDone(); U.loadFrom(say => CL.load(k, say), '클라우드 저장 불러오는 중'); } }, '불러오기') : null,
          m ? h('button', { class: 'btn ghost sm', onclick: async () => { if (!confirm(`${names[k]}를 지웁니다.`)) return; try { await CL.remove(k); draw(await CL.slots()); } catch (er) { toast(er.message); } } }, '삭제') : null));
    }));
  };
  CL.slots().then(draw).catch(e => box.replaceChildren(h('div', { class: 'result' }, h('b', null, '목록을 불러오지 못했습니다'), h('span', { class: 'mute' }, e.message))));
  return box;
};
function cloudCard() {
  const CL = U.cloud, wrap = h('div');
  const paint = async () => {
    await CL.init();
    const parts = [];
    if (CL.err) parts.push(h('div', { class: 'result' }, h('b', null, '로그인 오류'), h('span', { class: 'mute' }, CL.err)));
    if (!CL.on()) {
      const u = h('input', { type: 'url', placeholder: 'https://xxxx.supabase.co', value: '' }), k = h('input', { type: 'text', placeholder: '공개 키 (publishable / anon)', value: '' });
      parts.push(h('p', { class: 'mute' }, '이 주소에서는 Supabase 설정을 찾지 못했습니다. Vercel 배포 주소에서는 자동으로 연결됩니다. 여기서 쓰려면 Supabase 프로젝트 URL과 공개 키를 넣으세요 (비밀 키는 넣지 마세요).'),
        h('div', { class: 'cform' }, u, k, h('button', { class: 'btn sm', onclick: async () => { if (/secret|service_role/i.test(k.value)) { toast('비밀 키는 넣으면 안 됩니다. 공개 키를 넣으세요.'); return; } await CL.setManual(u.value, k.value); paint(); } }, '연결')));
    } else if (!CL.logged()) {
      const em = h('input', { type: 'email', placeholder: '이메일 주소', autocomplete: 'email' }), msg = h('div', { class: 'mute' }), pv = await CL.providers();
      parts.push(h('p', { class: 'mute' }, '로그인하면 커리어를 클라우드 슬롯 8개(+시즌 끝 자동 저장)에 올려 다른 기기에서 이어 할 수 있습니다.'),
        h('div', { class: 'cform' }, em, h('button', { class: 'btn sm', onclick: async e => { if (!/@/.test(em.value)) { toast('이메일 주소를 확인해 주세요.'); return; } e.target.disabled = true; try { await CL.sendLink(em.value.trim()); msg.textContent = `${em.value}로 로그인 링크를 보냈습니다. 메일의 링크를 이 브라우저에서 열면 로그인됩니다.`; } catch (er) { msg.textContent = '보내지 못했습니다: ' + er.message; } e.target.disabled = false; } }, '로그인 링크 보내기'), pv.google ? h('button', { class: 'btn ghost sm', onclick: () => CL.google() }, '구글로 로그인') : null, pv.github ? h('button', { class: 'btn ghost sm', onclick: () => CL.github() }, 'GitHub로 로그인') : null), msg);
    } else {
      parts.push(h('div', { class: 'srow' }, h('div', null, h('div', { style: { fontWeight: 600 } }, CL.sess.email || '로그인됨'), h('div', { class: 'mute', style: { fontSize: '12px' } }, CL.cfg.src === 'vercel' ? 'Vercel 연동 설정' : '직접 넣은 설정')), h('button', { class: 'btn ghost sm', onclick: () => { CL.logout(); paint(); } }, '로그아웃')),
        row('시즌이 끝날 때 자동 저장', "시즌 결산마다 '자동 저장' 슬롯에 덮어씁니다", toggle('cloudAuto', CL.autoOn(), v => CL.setAuto(v))),
        U.cloudSlotsBox());
    }
    if (CL.on() && CL.cfg.src === 'manual') parts.push(h('div', { style: { marginTop: '6px' } }, h('button', { class: 'btn ghost sm', onclick: async () => { await CL.setManual('', ''); paint(); } }, '직접 넣은 설정 지우기')));
    wrap.replaceChildren(...parts);
  };
  paint();
  return card('클라우드 저장', 'Supabase에 저장합니다. 저장 내용은 저장 파일 내보내기와 같고(압축), 로그인한 본인만 볼 수 있습니다.', wrap);
}
// v62: 파일을 고르면 이름·크기만 보여 주고, 확인하면 지금 게임을 내린 뒤 흘려 읽는다
function saveInput(onOk) {
  return h('input', { type: 'file', accept: '.json,.txt,.gz,application/json,application/gzip', style: { display: 'none' }, onchange: e => { const f = e.target.files[0]; e.target.value = ''; if (f) onOk(f); } });
}
const loadFile = f => U.loadFrom(async say => { const o = await G.TCG.parseBlob(f, n => say(`읽는 중 ${Math.min(99, Math.round(n / Math.max(1, f.size) * 100))}%`)).catch(() => null); if (!o || !o.w || !o.p) throw new Error('저장 파일 형식이 맞지 않습니다.'); return o; }, '저장 파일 불러오는 중');
// 처음 화면에서 바로 불러오기
U.pickSaveFile = function () {
  const inp = saveInput(async f => {
    const cur = U.S();
    if (cur && cur.phase !== 'retired') {
      const ok = await U.overlay(close => [h('div', { class: 'head' }, h('h2', null, '저장 파일 불러오기'), h('span', { class: 'mute' }, `${f.name} (${fmtSz(f.size)})`)), h('div', { class: 'body' }, h('p', { class: 'mute' }, '진행 중인 커리어를 덮어씁니다.'), h('div', { style: { display: 'flex', gap: '8px', justifyContent: 'flex-end' } }, h('button', { class: 'btn ghost', onclick: () => close(false) }, '취소'), h('button', { class: 'btn gold', onclick: () => close(true) }, '불러오기')))]);
      if (!ok) return;
    }
    loadFile(f);
  });
  document.body.append(inp); inp.click(); setTimeout(() => inp.remove(), 60000);
};
// 저장 파일 다운로드: claude.ai 안에서는 downloads 기능, 그 밖(Vercel 등)에서는 브라우저 다운로드
U.exportSave = async function (obj, gz) { // v63: gz=true면 압축 파일(.json.gz), 아니면 줄을 나눈 읽기 쉬운 JSON
  const S = obj || U.S(); if (!S) return; const tt = toast(gz ? '압축 파일을 만드는 중…' : '저장 파일을 만드는 중…', 60000);
  const o = G.TCG.serObj(S, true) || G.TCG.serObj(Object.assign({}, S, { phase: S.mode === 'world' ? 'world' : 'window' }), true);
  if (!obj || obj === U.S()) try { const sd = U.sideBundle ? await U.sideBundle(S) : null; if (sd) o.side = sd; } catch (e) { console.error(e); } // v83
  const R = await G.TCG.saveBlob(o, !!gz, !gz), blob = R.blob; if (tt) tt.remove(); // v62: 조각으로 만든 Blob (큰 저장도 한 문자열로 만들지 않음)
  const safe = (S.p.name || 'player').replace(/[^\w가-힣-]+/g, '_').slice(0, 24);
  const fn = (S.mode === 'world' ? `RoadToLegend_관전모드_${S.w.year}.json` : `RoadToLegend_${safe}_${S.p.age}세_${S.w.year}.json`) + (R.gz ? '.gz' : '');
  try {
    const dl = G.claude && G.claude.use ? await Promise.race([G.claude.use('downloads'), new Promise(r => setTimeout(() => r(null), 2500))]) : null;
    if (dl && !R.gz && blob.size < 64e6) { try { await dl.save({ filename: fn, data: await blob.text() }); toast('저장 파일을 내보냈습니다.'); } catch (e) { if (e && e.code !== 'declined') toast('파일 저장을 할 수 없는 환경입니다.'); } return; }
  } catch (e) { /* 아래 방식으로 */ }
  try {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = fn; document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 4000); toast('저장 파일을 내려받았습니다.');
  } catch (e) { toast('파일 저장을 할 수 없는 환경입니다.'); }
};
})(window);
