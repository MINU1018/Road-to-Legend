// 클라우드 저장 (v44) — Supabase Auth(이메일 로그인 링크 · 구글 · GitHub) + Storage('saves' 버킷)
// 설정 값(프로젝트 URL · 공개 키)은 Vercel 배포에서는 /api/config(서버 환경 변수)에서, 그 밖에서는 설정 화면에 직접 넣은 값(이 브라우저에 저장)에서 읽는다
// 저장 파일 = '저장 파일 내보내기'와 같은 내용(gzip 압축). 경로: saves/<사용자 id>/<슬롯>.json.gz + <슬롯>.meta.json(선수·시즌 요약)
// 비밀 키(service role / secret)는 쓰지 않는다. 각 사용자는 자기 폴더만 읽고 쓸 수 있게 Storage 정책을 건다 (README '클라우드 저장' 참고)
(function (G) {
const U = G.TCUI = G.TCUI || {};
const LSK = 'rtl-cloud', BUCKET = 'saves', SLOTS = ['slot1', 'slot2', 'slot3', 'slot4', 'slot5', 'slot6', 'slot7', 'slot8'], AUTO = 'auto'; // v76: 3칸 → 8칸 (정책은 사용자 폴더 기준이라 SQL 변경 없음)
const CL = U.cloud = { cfg: null, sess: null, ready: false, err: null, list: null };
const ls = { get: k => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } } };
const st = () => ls.get(LSK) || {};
const put = o => ls.set(LSK, Object.assign(st(), o));
// ---------- 설정 ----------
CL.init = async function () {
  if (CL.ready) return CL;
  const s = st();
  let cfg = s.url && s.key ? { url: s.url, key: s.key, src: 'manual' } : null;
  if (!cfg && /^https?:/.test(location.protocol)) {
    try { const r = await Promise.race([fetch('/api/config', { cache: 'no-store' }), new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 4000))]); if (r.ok) { const j = await r.json(); if (j && j.url && j.key) cfg = { url: j.url.replace(/\/+$/, ''), key: j.key, src: 'vercel' }; } } catch (e) { /* 설정 없음 */ }
  }
  CL.cfg = cfg; CL.sess = s.sess || null;
  // 로그인 링크·GitHub 로그인에서 돌아온 경우: 주소의 #access_token=… 을 세션으로
  if (location.hash && /access_token=/.test(location.hash)) {
    const q = new URLSearchParams(location.hash.slice(1));
    CL.sess = { at: q.get('access_token'), rt: q.get('refresh_token'), exp: Date.now() / 1000 + (+q.get('expires_in') || 3600) };
    history.replaceState(null, '', location.pathname + location.search);
    await CL.who(); put({ sess: CL.sess }); CL.justIn = true;
  } else if (location.hash && /error_description=/.test(location.hash)) {
    const q = new URLSearchParams(location.hash.slice(1)); CL.err = q.get('error_description'); if (/provider is not enabled|Unsupported provider/i.test(CL.err || '')) CL.err = '이 로그인 방식이 Supabase에서 아직 켜져 있지 않습니다 (Authentication → Sign In / Providers).'; history.replaceState(null, '', location.pathname + location.search);
  }
  CL.ready = true; return CL;
};
CL.setManual = (url, key) => { CL._prov = null; put({ url: (url || '').trim().replace(/\/+$/, ''), key: (key || '').trim() }); CL.ready = false; return CL.init(); };
CL.on = () => !!CL.cfg;
CL.logged = () => !!(CL.sess && CL.sess.at);
const H = (auth, extra) => Object.assign({ apikey: CL.cfg.key }, auth && CL.sess ? { Authorization: 'Bearer ' + CL.sess.at } : { Authorization: 'Bearer ' + CL.cfg.key }, extra || {});
async function fresh() {
  if (!CL.logged()) throw new Error('로그인이 필요합니다.');
  if (CL.sess.exp && CL.sess.exp - Date.now() / 1000 > 60) return;
  const r = await fetch(CL.cfg.url + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: H(false, { 'Content-Type': 'application/json' }), body: JSON.stringify({ refresh_token: CL.sess.rt }) });
  if (!r.ok) { CL.logout(); throw new Error('로그인이 만료되었습니다. 다시 로그인해 주세요.'); }
  const j = await r.json(); CL.sess = Object.assign(CL.sess, { at: j.access_token, rt: j.refresh_token, exp: Date.now() / 1000 + (j.expires_in || 3600) }); put({ sess: CL.sess });
}
CL.who = async function () {
  try { const r = await fetch(CL.cfg.url + '/auth/v1/user', { headers: H(true) }); if (!r.ok) return null; const j = await r.json(); CL.sess.uid = j.id; CL.sess.email = j.email || (j.user_metadata && (j.user_metadata.user_name || j.user_metadata.email)) || ''; return j; } catch (e) { return null; }
};
// ---------- 로그인 ----------
const back = () => location.origin + location.pathname;
CL.sendLink = async function (email) {
  const r = await fetch(CL.cfg.url + '/auth/v1/otp?redirect_to=' + encodeURIComponent(back()), { method: 'POST', headers: H(false, { 'Content-Type': 'application/json' }), body: JSON.stringify({ email, create_user: true }) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.msg || j.error_description || j.message || ('오류 ' + r.status)); }
  return true;
};
// 소셜 로그인 (Supabase Authentication → Providers에서 켠 것만 동작): 'google' | 'github'
CL.oauth = provider => { location.href = CL.cfg.url + '/auth/v1/authorize?provider=' + provider + '&redirect_to=' + encodeURIComponent(back()); };
// 켜져 있는 로그인 방식 (/auth/v1/settings → external.google 등). 켜지 않은 방식의 버튼은 숨긴다
CL.providers = async function () {
  if (CL._prov) return CL._prov;
  try { const r = await fetch(CL.cfg.url + '/auth/v1/settings', { headers: H(false) }); const j = r.ok ? await r.json() : null; CL._prov = j && j.external ? j.external : { email: true, google: true, github: true }; } catch (e) { CL._prov = { email: true, google: true, github: true }; }
  return CL._prov;
};
CL.github = () => CL.oauth('github');
CL.google = () => CL.oauth('google');
CL.logout = function () { if (CL.sess && CL.cfg) fetch(CL.cfg.url + '/auth/v1/logout', { method: 'POST', headers: H(true) }).catch(() => {}); CL.sess = null; CL.list = null; put({ sess: null }); };
// ---------- 압축 ----------
async function gz(text) { if (!G.CompressionStream) return new Blob([text], { type: 'application/json' }); const s = new Blob([text]).stream().pipeThrough(new CompressionStream('gzip')); return new Blob([await new Response(s).arrayBuffer()], { type: 'application/gzip' }); }
async function gunz(blob, isGz) { if (!isGz) return await blob.text(); const s = blob.stream().pipeThrough(new DecompressionStream('gzip')); return await new Response(s).text(); }
// ---------- 저장소 ----------
const pathOf = slot => `${CL.sess.uid}/${slot}`;
async function up(path, body, type) {
  const r = await fetch(`${CL.cfg.url}/storage/v1/object/${BUCKET}/${path}`, { method: 'POST', headers: H(true, { 'Content-Type': type, 'x-upsert': 'true', 'cache-control': 'no-cache' }), body });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || j.error || ('업로드 오류 ' + r.status) + (r.status === 404 || /bucket/i.test(j.message || '') ? ' — Supabase에 saves 버킷이 없습니다' : '')); }
}
CL.metaOf = S => ({ name: S.mode === 'world' ? '관전 모드' : (S.p && S.p.name) || '-', age: S.p ? S.p.age : null, mode: S.wc ? 'wc' : S.mode === 'world' ? 'world' : 'career', club: S.car && S.w && S.w.clubs[S.car.club] ? S.w.clubs[S.car.club].name : '', season: S.w ? C.wLabel(S.w.year) : '', date: S.w && S.w.cal ? S.w.cal.d : null, at: Date.now(), ver: G.TC && G.TC.VERSION || '' });
const C = G.TC;
CL.save = async function (S, slot, prog) {
  await fresh(); if (!CL.sess.uid) await CL.who(); prog = prog || CL.prog;
  const o = G.TCG.serObj(S, true) || G.TCG.serObj(Object.assign({}, S, { phase: S.mode === 'world' ? 'world' : 'window' }), true);
  try { const sd = G.TCUI && G.TCUI.sideBundle ? await G.TCUI.sideBundle(S) : null; if (sd) { prog && prog('경기 기록 모으는 중'); o.side = sd; } } catch (e) { console.error(e); } // v83: 경기 상세·이적 기록도 함께
  // v62: 저장 전체를 한 문자열로 만들지 않고 조각조각 압축한다 (큰 저장에서 메모리 부족 방지)
  prog && prog('압축하는 중');
  const R = await G.TCG.saveBlob(o, true), b = R.blob, meta = Object.assign(CL.metaOf(S), { size: b.size, raw: R.raw, gz: R.gz, fmt: 2 });
  // v61: Supabase 무료 요금제는 파일 하나에 50MB 제한 — 압축본이 PART를 넘으면 나눠 올리고(.p0, .p1 …), 불러올 때 이어 붙인다
  const old = (CL.list || {})[slot] || {}, base = pathOf(slot) + '.json' + (meta.gz ? '.gz' : '');
  if (b.size > CL.PART) { const n = Math.ceil(b.size / CL.PART); meta.parts = n;
    for (let i = 0; i < n; i++) { prog && prog(`올리는 중 ${i + 1}/${n}`); await up(`${base}.p${i}`, b.slice(i * CL.PART, (i + 1) * CL.PART, b.type), b.type); }
    await del([base].concat(old.parts > n ? Array.from({ length: old.parts - n }, (_, i) => `${base}.p${n + i}`) : [])); }
  else { prog && prog('올리는 중'); await up(base, b, b.type); if (old.parts) await del(Array.from({ length: old.parts }, (_, i) => `${base}.p${i}`)); }
  await up(pathOf(slot) + '.meta.json', new Blob([JSON.stringify(meta)], { type: 'application/json' }), 'application/json');
  CL.list = null; return meta;
};
CL.PART = 40 * 1024 * 1024;
async function del(paths) { if (!paths.length) return; try { await fetch(`${CL.cfg.url}/storage/v1/object/${BUCKET}`, { method: 'DELETE', headers: H(true, { 'Content-Type': 'application/json' }), body: JSON.stringify({ prefixes: paths }) }); } catch (e) { } }
CL.slots = async function () {
  await fresh(); if (!CL.sess.uid) await CL.who();
  const r = await fetch(`${CL.cfg.url}/storage/v1/object/list/${BUCKET}`, { method: 'POST', headers: H(true, { 'Content-Type': 'application/json' }), body: JSON.stringify({ prefix: CL.sess.uid + '/', limit: 100, offset: 0, sortBy: { column: 'name', order: 'asc' } }) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error(j.message || ('목록 오류 ' + r.status)); }
  const files = await r.json(), out = {};
  for (const f of files) { const m = f.name.match(/^([\w-]+)\.meta\.json$/); if (!m) continue;
    try { const g = await fetch(`${CL.cfg.url}/storage/v1/object/authenticated/${BUCKET}/${CL.sess.uid}/${f.name}`, { headers: H(true), cache: 'no-store' }); if (g.ok) out[m[1]] = await g.json(); } catch (e) { } }
  CL.list = out; return out;
};
// v62: 받는 대로 압축을 풀고 항목별로 읽는다 — 예전에는 전체를 한 문자열로 만든 뒤 JSON.parse 해서, 큰 저장은 메모리 부족으로 탭이 다시 열렸다
CL.load = async function (slot, prog) {
  await fresh(); if (!CL.list || !CL.list[slot]) { try { await CL.slots(); } catch (e) { } } const meta = (CL.list || {})[slot] || {};
  const base = `${CL.cfg.url}/storage/v1/object/authenticated/${BUCKET}/${pathOf(slot)}.json${meta.gz === 0 ? '' : '.gz'}`;
  const urls = meta.parts ? Array.from({ length: meta.parts }, (_, i) => `${base}.p${i}`) : [base];
  let k = 0, rd = null; const tot = meta.size || 0;
  const src = new ReadableStream({ async pull(ctl) {
    for (;;) {
      if (!rd) { if (k >= urls.length) { ctl.close(); return; } const r = await fetch(urls[k], { headers: H(true), cache: 'no-store' }); k++; if (!r.ok) throw new Error('불러오기 오류 ' + r.status + (urls.length > 1 ? ` (조각 ${k}/${urls.length})` : '')); rd = r.body.getReader(); }
      const x = await rd.read(); if (x.done) { rd = null; continue; } ctl.enqueue(x.value); return; } } });
  let got = 0; const cnt = new TransformStream({ transform(ch, ctl) { got += ch.length; ctl.enqueue(ch); } });
  const o = await G.TCG.parseStream(src.pipeThrough(cnt), meta.gz !== 0, () => { prog && prog(tot ? `받는 중 ${Math.min(99, Math.round(got / tot * 100))}%` : `받는 중 ${(got / 1048576).toFixed(0)}MB`); });
  if (!o || !o.w) throw new Error('저장 파일 형식이 맞지 않습니다.');
  return o;
};
CL.remove = async function (slot) {
  await fresh();
  const r = await fetch(`${CL.cfg.url}/storage/v1/object/${BUCKET}`, { method: 'DELETE', headers: H(true, { 'Content-Type': 'application/json' }), body: JSON.stringify({ prefixes: [pathOf(slot) + '.json.gz', pathOf(slot) + '.json', pathOf(slot) + '.meta.json'].concat(Array.from({ length: Math.max(((CL.list || {})[slot] || {}).parts || 0, 12) }, (_, i) => pathOf(slot) + '.json.gz.p' + i)) }) });
  if (!r.ok) throw new Error('삭제 오류 ' + r.status); CL.list = null;
};
// 시즌이 끝날 때 자동 백업 (설정에서 켬): 'auto' 슬롯
CL.autoOn = () => !!st().auto;
CL.setAuto = v => put({ auto: !!v });
CL.autoKick = function (S) {
  if (!CL.autoOn() || !CL.on() || !CL.logged() || !S || S.viewOnly) return;
  const key = (S.w && S.w.year) + '|' + ((S.hist || []).length);
  if (st().lastAuto === key) return; put({ lastAuto: key });
  CL.save(S, AUTO).then(() => U.toast && U.toast('클라우드에 자동 저장했습니다.')).catch(e => { console.error(e); U.toast && U.toast('클라우드 자동 저장 실패: ' + e.message); });
};
// v54 프로필 사진 원본: saves/<사용자 id>/photos/<사진 id>.jpg (저장 파일과 같은 버킷·같은 폴더 정책)
const b64Blob = url => { const [h0, b] = String(url).split(','); const mime = (h0.match(/data:([^;]+)/) || [])[1] || 'image/jpeg'; const bin = atob(b), a = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: mime }); };
CL.putPhoto = async function (id, dataUrl) { await fresh(); if (!CL.sess.uid) await CL.who(); await up(`${CL.sess.uid}/photos/${id}.jpg`, b64Blob(dataUrl), 'image/jpeg'); return true; };
CL.getPhoto = async function (id) {
  await fresh(); if (!CL.sess.uid) await CL.who();
  const r = await fetch(`${CL.cfg.url}/storage/v1/object/authenticated/${BUCKET}/${CL.sess.uid}/photos/${id}.jpg`, { headers: H(true), cache: 'no-store' }); if (!r.ok) throw new Error('사진 불러오기 오류 ' + r.status);
  const b = await r.blob(); return await new Promise((res, rej) => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.onerror = rej; fr.readAsDataURL(b); });
};
CL.delPhoto = async function (id) { await fresh(); if (!CL.sess.uid) await CL.who(); await fetch(`${CL.cfg.url}/storage/v1/object/${BUCKET}`, { method: 'DELETE', headers: H(true, { 'Content-Type': 'application/json' }), body: JSON.stringify({ prefixes: [`${CL.sess.uid}/photos/${id}.jpg`] }) }); };
CL.SLOTS = SLOTS; CL.AUTO = AUTO;
})(window);
