// 로드 투 레전드 — AI 프로필 사진 (v65, Google Gemini 'Nano Banana')
// · 기준 얼굴 사진(직접 올린 사진)을 참고 이미지로 넣고, 지금 나이·구단·시즌·포지션·등번호에 맞춘 프로필 사진을 만든다
// · API 키는 이 기기 브라우저(localStorage)에만 둔다 — 세이브·클라우드·내보내기 파일에 들어가지 않는다. 요청은 브라우저에서 Google로 바로 간다
// · 이적·새 시즌이 되면 알림(할 일)에 '새 사진 만들기'를 띄운다 (설정에서 끌 수 있음)
(function (G) {
const C = G.TC, U = G.TCUI, h = U.h;
const S = () => U.S();
const toast = (t, ms) => U.toast && U.toast(t, ms);
const KK = 'rtl_gem_key', MK = 'rtl_gem_model', AK = 'rtl_gem_ask';
const MODELS = [['gemini-nano-banana-2.1', 'Nano Banana 2.1', '장당 약 $0.03~0.05'], ['gemini-3-pro-image', 'Nano Banana Pro', '장당 약 $0.13 · 더 정교']];
const ls = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { } return null; };
const AI = U.ai = {
  key: () => ls(KK) || '', setKey: k => ls(KK, k ? k.trim() : null),
  model: () => ls(MK) || MODELS[0][0], setModel: m => ls(MK, m),
  ask: () => ls(AK) === '1', setAsk: on => ls(AK, on ? '1' : '0'), // v79: 기본은 끔 — 알림 없이 설정 > 기타에서 원할 때 만든다
  on: () => !!AI.key()
};
const loadImg = src => new Promise((res, rej) => { const im = new Image(); im.onload = () => res(im); im.onerror = () => rej(new Error('이미지를 읽지 못했습니다')); im.src = src; });
async function toJpeg(src, M, q) { const im = await loadImg(src), k = Math.min(1, M / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.round(im.naturalWidth * k); c.height = Math.round(im.naturalHeight * k); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(im, 0, 0, c.width, c.height); return U.encImg ? U.encImg(c, q || .9) : c.toDataURL('image/jpeg', q || .9); } // v73: 투명 배경 유지
// 지금 구단·시즌 — 이 값이 지난 AI 사진과 다르면 '새 사진' 제안
const curKey = s => `${s.car && s.car.club || ''}|${s.w.year}`;
const seasonLab = s => `${s.w.year}/${String((s.w.year + 1) % 100).padStart(2, '0')}`;
const POSN = { GK: 'goalkeeper', CB: 'centre-back', LB: 'left-back', RB: 'right-back', LWB: 'left wing-back', RWB: 'right wing-back', CDM: 'defensive midfielder', CM: 'central midfielder', CAM: 'attacking midfielder', LM: 'left midfielder', RM: 'right midfielder', LW: 'left winger', RW: 'right winger', CF: 'centre-forward', ST: 'striker' };
const KIT = [['home', '홈 유니폼'], ['away', '원정 유니폼'], ['nt', '대표팀 유니폼'], ['train', '훈련복'], ['suit', '정장 (시상식)']];
const BG = [['white', '완전 흰 배경'], ['studio', '미디어데이 스튜디오'], ['stadium', '경기장'], ['training', '훈련장']];
// v70: 시즌마다 유니폼 디자인·스폰서 (구단·시즌으로 고정 — 같은 시즌은 늘 같고, 스폰서는 몇 시즌, 용품사는 더 길게 간다)
const MAKERS = ['Nike', 'Adidas', 'Puma', 'New Balance', 'Kappa', 'Macron', 'Umbro', 'Hummel', 'Joma', 'Castore', 'Errea'];
const SPA = ['Aero', 'Nova', 'Vertex', 'Lumen', 'Orion', 'Strata', 'Kairo', 'Helix', 'Zentra', 'Altus', 'Meridian', 'Solace', 'Arden', 'Velo', 'Northstar', 'Corva', 'Bluecrest', 'Ionix', 'Tessar', 'Quanta'];
const SPB = ['Air', 'Bank', 'Mobile', 'Motors', 'Energy', 'Pay', 'Tech', 'Logistics', 'Travel', 'Systems', 'Insurance', 'Telecom', 'Cloud', 'Foods', 'Airways'];
const PAT = [['solid', 'single main colour with a clean, minimal body', '단색', 30], ['trim', 'main colour body with contrasting trim on the collar, cuffs and side panels', '포인트 배색', 22], ['vstripe', 'bold vertical stripes in the two club colours', '세로 줄무늬', 9], ['hoops', 'horizontal hoops in the two club colours', '가로 줄무늬', 5], ['sash', 'a diagonal sash across the chest in the secondary colour', '사선 띠', 6], ['pin', 'thin pinstripes in the secondary colour', '핀스트라이프', 8], ['fade', 'a subtle tonal gradient from top to bottom', '그라데이션', 8], ['tone', 'a subtle tone-on-tone geometric pattern woven into the fabric', '톤온톤 패턴', 8], ['shoulder', 'contrasting shoulder yoke in the secondary colour', '어깨 배색', 4]];
const COLL = [['crew', 'a ribbed crew neck', '라운드넥'], ['v', 'a V-neck', 'V넥'], ['polo', 'a buttoned polo collar', '폴로 칼라'], ['wrap', 'a wrap-over crossover collar', '교차 칼라']];
const sr = k => { let h = 2166136261; for (let i = 0; i < k.length; i++) { h ^= k.charCodeAt(i); h = Math.imul(h, 16777619); } return () => { h ^= h << 13; h ^= h >>> 17; h ^= h << 5; return ((h >>> 0) % 1e6) / 1e6; }; };
const wp = (r, L) => { let t = 0; for (const x of L) t += x[3]; let v = r() * t; for (const x of L) { v -= x[3]; if (v <= 0) return x; } return L[0]; };
AI.kitSpec = function (cid, year, kind, roll) {
  const base = sr('kitc|' + cid), off = Math.floor(base() * 6), sdur = 2 + Math.floor(base() * 3), mdur = 4 + Math.floor(base() * 4);
  const ep = Math.floor((year + off) / sdur), em = Math.floor((year + off * 2) / mdur);
  const rs = sr(`spon|${cid}|${ep}`), rm = sr(`mk|${cid}|${em}`), rd = sr(`kit|${cid}|${year}|${kind}|${roll || 0}`);
  const spon = SPA[Math.floor(rs() * SPA.length)] + ' ' + SPB[Math.floor(rs() * SPB.length)], sleeve = SPA[Math.floor(rs() * SPA.length)] + ' ' + SPB[Math.floor(rs() * SPB.length)];
  const pat = wp(rd, PAT), coll = COLL[Math.floor(rd() * COLL.length)];
  return { maker: MAKERS[Math.floor(rm() * MAKERS.length)], spon, sleeve, pat, coll, sEnd: (Math.floor((year + off) / sdur) + 1) * sdur - off - 1 };
};
const SPONS = [['auto', '시즌 자동 (가상 스폰서)'], ['real', '그 시즌 실제 스폰서'], ['custom', '직접 입력'], ['none', '스폰서 없음']];
const DESIGN = [['auto', '시즌 새 디자인'], ['keep', '지난 사진 디자인 유지'], ['real', 'AI에 맡김']];
const COMP = [['keep', '지난 사진 구도 유지'], ['free', '새 구도']];
const MOOD = [['serious', '진지하게'], ['smile', '미소'], ['proud', '팔짱 낀 자신감']];
// 기준 얼굴 사진: 직접 올린 사진(AI 사진은 기준이 되지 않음 — 만들수록 얼굴이 흐트러지지 않게)
AI.refOf = s => (s.p.aiRef && s.p.aiRef.src) ? s.p.aiRef : (s.p.photoSrc || s.p.photo) && !s.p.photoAI ? { src: s.p.photoSrc || s.p.photo, age: s.p.age } : null;
AI.noteUpload = async function (s) { // 직접 사진을 올렸을 때 (ui_conv의 U.pickPhoto 뒤)
  if (!s || !s.p) return; s.p.photoAI = false; const src = s.p.photoSrc || s.p.photo; if (!src) return;
  try { s.p.aiRef = { src: await toJpeg(src, 1024, .9), age: s.p.age }; } catch (e) { }
};
function prompt(s, o) {
  const c = s.w.clubs[s.car.club] || {}, ref = AI.refOf(s), age = s.p.age, ra = ref && ref.age ? ref.age : null, prev = AI.prevOf(s);
  const nat = (C.natName && C.natName(s.p.nat)) || s.p.nat || '', clubN = c.en ? (c.name && c.name !== c.en ? `${c.en} (${c.name})` : c.en) : (c.name || 'a professional club');
  const K = AI.kitSpec(s.car.club, s.w.year, o.kit, (s.p.kitRoll || {})[s.w.year + o.kit]), cols = `club colours ${c.c1 || ''} and ${c.c2 || ''}`;
  const sp = !o.logo || o.spon === 'none' ? 'no shirt sponsor' : o.spon === 'custom' && o.sponN ? `the front shirt sponsor wordmark "${o.sponN}"` : o.spon === 'real' ? 'the real shirt sponsor of that era' : `the front shirt sponsor wordmark "${K.spon}" and a small sleeve sponsor "${K.sleeve}"`;
  const des = o.design === 'keep' && prev ? 'exactly the same shirt design, sponsor and kit manufacturer as in the previous profile photo' : o.design === 'real' ? `the ${seasonLab(s)} season design` : `a new ${seasonLab(s)} season design by ${K.maker}: ${K.pat[1]}, ${K.coll[1]}`;
  const kit = o.kit === 'nt' ? `the ${nat} national team ${o.logo ? 'official' : 'plain'} shirt${o.design === 'auto' ? ` (${seasonLab(s)} design by ${K.maker}, ${K.pat[1]}, ${K.coll[1]})` : ''}` : o.kit === 'train' ? `the ${clubN} training top${o.logo ? ` with the club crest and ${sp}` : ''}` : o.kit === 'suit' ? 'a smart dark suit and tie, as at an awards ceremony'
    : `the ${clubN} ${o.kit === 'away' ? 'away' : 'home'} kit for the ${seasonLab(s)} season — ${des} (${cols})${o.logo ? `, with the club crest${o.design === 'keep' && prev ? '' : `, the ${K.maker} logo and ${sp}`}` : ', plain without logos or sponsor'}`;
  const bg = { white: 'a pure, solid white background (#FFFFFF) with no shadows, gradient, floor line or props — like a cut-out studio shot', studio: 'a club media-day studio backdrop with soft lighting', stadium: `the pitch of ${clubN}'s stadium with stands softly blurred behind`, training: 'the club training ground with soft daylight' }[o.bg] || 'a pure white background';
  const mood = { serious: 'A focused, serious expression', smile: 'A natural, confident smile', proud: 'Arms folded with a proud, confident look' }[o.mood];
  const keep = o.comp === 'keep' && prev;
  const L = [
    `Use the person in the ${keep ? 'first ' : ''}reference photo as the subject. Keep the same face, identity, facial features, skin tone, eye colour and hairline so they are clearly recognisable.`,
    keep ? 'The second image is their previous profile photo: keep exactly the same composition, framing, crop, camera angle, camera distance, body pose, head position and lighting as that photo, and change only what is described below (age, kit, sponsor, background).' : '',
    ra && ra !== age ? `In the reference photo the person is about ${ra} years old; show them at age ${age}${age > ra ? ' with natural, subtle ageing' : ' looking slightly younger'}.` : `Show them at age ${age}.`,
    `They are a professional football (soccer) ${POSN[s.p.pos] || 'player'} for ${o.kit === 'nt' ? 'the ' + nat + ' national team' : clubN}.`,
    `Wearing ${kit}${o.kit !== 'suit' && s.p.num ? `, shirt number ${s.p.num}` : ''}${o.kit !== 'suit' && o.kit !== 'nt' && s.wc && s.wc.cap && s.wc.cap.club === s.car.club ? ', with a captain\'s armband on the left arm' : ''}.`,
    `Setting: ${bg}. ${mood}.${keep ? '' : ' Chest-up portrait, facing the camera, head and shoulders centred with some space above the head.'}`,
    o.bg === 'white' ? 'The background must stay completely plain white edge to edge so the player can be cut out cleanly.' : '',
    'Photorealistic, like an official club photo. The shirt fabric, crest and sponsor print should look like a real manufactured football shirt. No added text, captions, borders or watermarks.'].filter(Boolean);
  if (o.extra) L.push('Additional request: ' + o.extra);
  return L.join(' ');
}
AI.prompt = (s, o) => prompt(s, o);
// 지난 프로필 사진 (구도 기준): 지금 쓰는 사진이 AI 사진이면 그것
AI.prevOf = s => s.p.photoAI && (s.p.photoSrc || s.p.photo) ? (s.p.photoSrc || s.p.photo) : null;
async function call(s, o, ref) {
  const key = AI.key(); if (!key) throw new Error('설정에서 Gemini API 키를 먼저 넣어 주세요.');
  const m = ref.src.match(/^data:([^;]+);base64,(.*)$/); if (!m) throw new Error('기준 사진을 읽지 못했습니다.');
  const prev = o.comp === 'keep' || o.design === 'keep' ? AI.prevOf(s) : null, pm = prev && prev.match(/^data:([^;]+);base64,(.*)$/);
  const parts = [{ text: prompt(s, o) }, { inline_data: { mime_type: m[1], data: m[2] } }]; if (pm) parts.push({ inline_data: { mime_type: pm[1], data: pm[2] } });
  const body = JSON.stringify({ contents: [{ parts }], generationConfig: { responseModalities: ['TEXT', 'IMAGE'], imageConfig: { aspectRatio: '4:5', imageSize: o.size || '1K' } } });
  let last = null;
  for (const ver of ['v1', 'v1beta']) {
    const ac = new AbortController(), tm = setTimeout(() => ac.abort(), 150000);
    let r; try { r = await fetch(`https://generativelanguage.googleapis.com/${ver}/models/${AI.model()}:generateContent`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': key }, body, signal: ac.signal }); }
    catch (e) { clearTimeout(tm); throw new Error(e.name === 'AbortError' ? '응답이 너무 늦어 멈췄습니다. 다시 시도해 주세요.' : '연결하지 못했습니다 (' + e.message + ')'); }
    clearTimeout(tm);
    const j = await r.json().catch(() => ({}));
    if (r.status === 404 && ver === 'v1') { last = j; continue; }
    if (!r.ok) { const msg = (j.error && j.error.message) || r.status; throw new Error(r.status === 400 && /API key/i.test(msg) ? 'API 키가 맞지 않습니다.' : r.status === 429 ? '요청 한도를 넘었습니다. 잠시 뒤에 다시 시도하거나 Google AI Studio의 결제·한도를 확인해 주세요.' : '생성 오류: ' + msg); }
    const parts = (((j.candidates || [])[0] || {}).content || {}).parts || [];
    const im = parts.find(p => !p.thought && (p.inlineData || p.inline_data));
    if (im) { const d = im.inlineData || im.inline_data; return `data:${d.mimeType || d.mime_type || 'image/png'};base64,${d.data}`; }
    const why = (j.promptFeedback && j.promptFeedback.blockReason) || (((j.candidates || [])[0] || {}).finishReason) || '';
    const txt = parts.filter(p => p.text && !p.thought).map(p => p.text).join(' ').slice(0, 160);
    throw new Error('이미지가 오지 않았습니다' + (why ? ` (${why})` : '') + (txt ? ` — ${txt}` : '') + '. 추가 요청을 바꾸거나 다시 시도해 주세요.');
  }
  throw new Error('이 모델을 찾지 못했습니다 (' + AI.model() + '). 설정에서 다른 모델을 골라 주세요.' + (last && last.error ? ' ' + last.error.message : ''));
}
// 만들기 창
AI.open = function () {
  const s = S(); if (!s || !s.p || !s.car) return;
  const o = Object.assign({ kit: 'home', bg: 'white', mood: 'serious', logo: true, size: '1K', extra: '', spon: 'auto', sponN: '', design: 'auto', comp: 'keep' }, s.p.aiOpt || {}); if (!s.p.aiOpt || !s.p.aiOpt.v70) { o.bg = 'white'; o.v70 = 1; }
  U.overlay(close => {
    const body = h('div', { class: 'body aigen' });
    const seg = (L, k) => h('div', { class: 'aiseg' }, ...L.map(([v, l]) => h('button', { class: o[k] === v ? 'on' : '', onclick: () => { o[k] = v; draw(); } }, l)));
    let busy = false, out = null, err = '';
    const kitLine = () => { const K = AI.kitSpec(s.car.club, s.w.year, o.kit, (s.p.kitRoll || {})[s.w.year + o.kit]);
      const t = o.design === 'keep' ? '지난 사진과 같은 디자인' : o.design === 'real' ? 'AI가 시즌에 맞게 정함' : `${K.maker} · ${K.pat[2]} · ${K.coll[2]}`;
      const sp = !o.logo || o.spon === 'none' ? '스폰서 없음' : o.spon === 'custom' ? (o.sponN || '(이름 입력)') : o.spon === 'real' ? '실제 스폰서' : `${K.spon} (${K.sEnd}/${String((K.sEnd + 1) % 100).padStart(2, '0')}까지) · 소매 ${K.sleeve}`;
      return h('div', { class: 'aikit' }, h('div', null, h('b', null, `${seasonLab(s)} ${o.kit === 'away' ? '원정' : o.kit === 'nt' ? '대표팀' : o.kit === 'train' ? '훈련복' : '홈'}`), h('span', { class: 'mute' }, ` · ${t} · ${sp}`)),
        o.design === 'auto' ? h('button', { class: 'btn ghost sm', onclick: () => { s.p.kitRoll = s.p.kitRoll || {}; const k = s.w.year + o.kit; s.p.kitRoll[k] = (s.p.kitRoll[k] || 0) + 1; draw(); } }, '↻ 다른 디자인') : null); };
    const draw = () => {
      const ref = AI.refOf(s), c = s.w.clubs[s.car.club] || {};
      U.rc(body,
        h('div', { class: 'airow' },
          h('div', { class: 'airef' }, ref ? h('img', { src: ref.src, alt: '' }) : h('div', { class: 'mute' }, '기준 사진 없음'), h('small', { class: 'mute' }, ref ? `기준 얼굴 · ${ref.age ? ref.age + '세 때' : ''}` : ''),
            h('button', { class: 'btn ghost sm', onclick: async () => { const im = await U.pickImage(); if (!im) return; try { s.p.aiRef = { src: await toJpeg(im.src, 1024, .9), age: s.p.age }; U.save && U.save(); } catch (e) { toast('사진을 읽지 못했습니다.'); } draw(); } }, ref ? '기준 사진 바꾸기' : '기준 사진 올리기')),
          h('div', { class: 'aiinfo' }, h('b', null, `${s.p.name} · ${s.p.age}세`), h('div', { class: 'mute' }, `${c.name || ''} · ${seasonLab(s)} 시즌 · ${s.p.pos}${s.p.num ? ' · ' + s.p.num + '번' : ''}`),
            h('div', { class: 'mute', style: { fontSize: '12px', marginTop: '6px', lineHeight: 1.5 } }, '기준 사진의 얼굴을 유지한 채 지금 나이·구단·시즌에 맞춰 만듭니다. 기준 사진은 직접 올린 사진만 쓰고, AI가 만든 사진은 기준이 되지 않습니다.'))),
        h('div', { class: 'aiopts' },
          h('label', null, h('span', null, '옷'), seg(KIT, 'kit')),
          h('label', null, h('span', null, '배경'), seg(BG, 'bg')),
          h('label', null, h('span', null, '표정'), seg(MOOD, 'mood')),
          h('label', null, h('span', null, '엠블럼·스폰서'), seg([[true, '넣기'], [false, '빼기']], 'logo')),
          h('label', null, h('span', null, '구도'), seg(COMP, 'comp'), !AI.prevOf(s) && o.comp === 'keep' ? h('small', { class: 'mute' }, '지난 AI 사진이 없어 새 구도로 만듭니다.') : null),
          o.kit !== 'suit' ? h('label', null, h('span', null, '유니폼 디자인'), seg(DESIGN, 'design')) : null,
          o.kit !== 'suit' && o.logo ? h('label', null, h('span', null, '스폰서'), seg(SPONS, 'spon'), o.spon === 'custom' ? h('input', { class: 'inp', value: o.sponN, placeholder: '스폰서 이름 (영문 권장)', oninput: e => { o.sponN = e.target.value; } }) : null) : null,
          o.kit !== 'suit' ? kitLine() : null,
          h('label', null, h('span', null, '화질'), seg([['1K', '1K'], ['2K', '2K (요금 더 높음)']], 'size')),
          h('label', null, h('span', null, '추가 요청'), h('input', { class: 'inp', value: o.extra, placeholder: '예: 머리를 짧게, 수염 조금, 비 오는 날', oninput: e => { o.extra = e.target.value; } }))),
        err ? h('div', { class: 'aierr' }, err) : null,
        out ? h('div', { class: 'aiout' }, h('img', { src: out, alt: '' })) : null,
        AI.on() ? null : h('div', { class: 'aiapp' }, h('b', null, 'API 키 없이 — Gemini 앱에서 만들기'),
          h('ol', null, h('li', null, '아래 \'프롬프트 복사\'를 누릅니다.'), h('li', null, (o.comp === 'keep' || o.design === 'keep') && AI.prevOf(s) ? 'Gemini 앱(또는 gemini.google.com)에 기준 사진을 먼저, 지난 사진을 두 번째로 올리고 복사한 글을 붙여 넣습니다. Google AI Pro 구독의 이미지 생성 한도 안에서 추가 비용 없이 만들어집니다.' : 'Gemini 앱(또는 gemini.google.com)에서 기준 사진을 올리고 복사한 글을 붙여 넣습니다. Google AI Pro 구독의 이미지 생성 한도 안에서 추가 비용 없이 만들어집니다.'), h('li', null, '만든 사진을 내려받아 \'앱에서 만든 사진 올리기\'로 넣습니다.')),
          h('div', { class: 'aibtns' }, h('button', { class: 'btn sm', onclick: async () => { const t = prompt(s, o); try { await navigator.clipboard.writeText(t); toast('프롬프트를 복사했습니다. Gemini 앱에 기준 사진과 함께 붙여 넣으세요.', 3600); } catch (e) { U.overlay(cl => [h('div', { class: 'head' }, h('h2', null, '프롬프트')), h('div', { class: 'body' }, h('textarea', { class: 'inp', style: { width: '100%', minHeight: '180px' } }, t))], { clickClose: true }); } } }, '프롬프트 복사'),
            ref ? h('a', { class: 'btn ghost sm', href: ref.src, download: `RTL_기준사진.jpg` }, '기준 사진 내려받기') : null,
            AI.prevOf(s) && (o.comp === 'keep' || o.design === 'keep') ? h('a', { class: 'btn ghost sm', href: AI.prevOf(s), download: `RTL_지난사진.jpg` }, '지난 사진 내려받기 (두 번째로 첨부)') : null,
            h('button', { class: 'btn ghost sm', onclick: async () => { const im = await U.pickImage(); if (!im) return; close(); const url = await U.cropImage(im); if (!url) return; await U.setPhoto(url); s.p.photoAI = true; s.p.aiAt = curKey(s); const H = s.p.photoHist || []; if (H.length) H[H.length - 1].ai = 1; U.save && U.save(); U.stay && U.stay(); } }, '앱에서 만든 사진 올리기'))),
        h('div', { class: 'aibtns' },
          out ? h('button', { class: 'btn sm', onclick: () => use(out) }, '이 사진 쓰기') : null,
          AI.on() ? h('button', { class: out ? 'btn ghost sm' : 'btn sm', disabled: busy || !ref ? true : null, onclick: run }, busy ? '만드는 중… (보통 10~40초)' : out ? '다시 만들기' : '만들기 (API)') : h('button', { class: 'btn ghost sm', onclick: () => { close(); U.go('settings'); } }, 'API 키 넣기 (설정)'),
          out ? h('a', { class: 'btn ghost sm', href: out, download: `RTL_${s.p.name}_${s.p.age}세_${seasonLab(s).replace('/', '-')}.png` }, '내려받기') : null,
          h('button', { class: 'btn ghost sm', onclick: () => { s.p.aiSkip = curKey(s); U.save && U.save(); close(); } }, '이번 시즌은 넘기기'),
          h('button', { class: 'btn ghost sm', onclick: () => close() }, '닫기')),
        AI.on() && h('small', { class: 'mute', style: { display: 'block', marginTop: '6px' } }, `모델: ${(MODELS.find(x => x[0] === AI.model()) || [0, AI.model(), ''])[1]} · ${(MODELS.find(x => x[0] === AI.model()) || [0, 0, ''])[2]} · 요금은 내 Google 계정에 청구`));
    };
    const run = async () => { const ref = AI.refOf(s); if (!ref || busy) return; busy = true; err = ''; draw(); s.p.aiOpt = Object.assign({}, o);
      try { out = await call(s, o, ref); } catch (e) { err = e.message || String(e); } busy = false; draw(); };
    const use = async src => { try { const im = await loadImg(src); close(); const url = await U.cropImage(im); if (!url) return; U._aiGen = true; await U.setPhoto(url); U._aiGen = false; s.p.photoAI = true; s.p.aiAt = curKey(s); const H = s.p.photoHist || []; if (H.length) H[H.length - 1].ai = 1; U.save && U.save(); U.stay && U.stay(); } catch (e) { toast('사진을 쓰지 못했습니다.'); } };
    draw();
    return [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '프로필 사진'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, 'AI로 만들기')), body];
  }, { cls: 'aibox' });
};
// 알림(할 일): 이적·새 시즌 뒤 아직 AI 사진을 안 만들었으면
AI.todo = function (s) {
  if (!AI.ask() || !s || !s.p || !s.car || !s.car.club || s.phase === 'retired' || !AI.refOf(s)) return [];
  const k = curKey(s); if (s.p.aiAt === k || s.p.aiSkip === k) return [];
  const why = s.p.aiAt && s.p.aiAt.split('|')[0] !== s.car.club ? '새 구단' : '새 시즌';
  return [[`AI 프로필 사진 (${why})`, `${s.p.age}세 · ${(s.w.clubs[s.car.club] || {}).name || ''} 유니폼으로`, () => AI.open()]];
};
// 설정 카드
U.aiSettingsCard = function () {
  const st = h('div', { class: 'mute', style: { fontSize: '12.5px' }, role: 'status' });
  const show = () => { st.textContent = AI.on() ? `키 저장됨 (끝 4자리 ${AI.key().slice(-4)}) · 이 기기에만 있음` : '키가 없습니다.'; };
  const inp = h('input', { class: 'inp', type: 'password', autocomplete: 'off', placeholder: 'Gemini API 키 (AIza…)', style: { flex: '1 1 220px' } });
  const card = h('div', { class: 'sec' }, h('h3', null, 'AI 프로필 사진 (Gemini)'),
    h('div', { class: 'in', style: { display: 'grid', gap: '10px' } },
      h('div', { class: 'mute', style: { fontSize: '12.5px', lineHeight: 1.6 } }, '직접 올린 얼굴 사진을 바탕으로 나이·구단·시즌에 맞춘 프로필 사진을 만듭니다. 키 없이도 \'프롬프트 복사\'로 Gemini 앱(구독 한도 안, 추가 비용 없음)에서 만들어 올릴 수 있습니다. 게임 안에서 바로 만들려면 Google AI Studio의 API 키가 필요하고, 요금은 그 계정에 청구됩니다(Google AI Pro는 매달 Gemini API 크레딧 $10 포함 — AI Studio에서 받기). 키는 이 기기 브라우저에만 저장되며 저장 파일·클라우드·내보내기에는 들어가지 않습니다. 요청은 이 브라우저에서 Google로 바로 갑니다. Google 쪽에서 사용 한도를 정해 두는 것을 권합니다.'),
      h('div', { style: { display: 'flex', gap: '8px', flexWrap: 'wrap' } }, inp,
        h('button', { class: 'btn sm', onclick: () => { if (!inp.value.trim()) return; AI.setKey(inp.value); inp.value = ''; show(); toast('키를 저장했습니다.'); } }, '저장'),
        h('button', { class: 'btn ghost sm', onclick: () => { AI.setKey(null); show(); toast('키를 지웠습니다.'); } }, '지우기')), st,
      h('label', { class: 'kvrow' }, h('span', null, '모델'), h('select', { class: 'ngsel', onchange: e => AI.setModel(e.target.value) }, ...MODELS.map(([v, l, d]) => { const op = h('option', { value: v }, `${l} — ${d}`); if (v === AI.model()) op.selected = true; return op; }))),
      h('label', { class: 'kvrow' }, h('span', null, '이적·새 시즌에 새 사진 제안 알림 (기본 꺼짐)'), h('input', { type: 'checkbox', checked: AI.ask() ? true : null, onchange: e => AI.setAsk(e.target.checked) })),
      h('div', null, h('button', { class: 'btn ghost sm', disabled: S() && S().car ? null : true, onclick: () => AI.open() }, '지금 만들기'))));
  show(); return card;
};
})(window);
