// 터치라인 — v73 선수단 계층 (FM식 4단계): 팀 리더 · 영향력 큰 선수 · 영향력 있는 선수 · 기타 선수
// 모든 구단·모든 선수(커리어·관전 공통, 내 선수 포함)에 매긴다. 나이(경험)·이 구단에서 보낸 시간·팀 안 실력 순위·출전·평점으로 정하고,
// 막 들어온 선수·어린 유망주·임대 선수는 위로 올라가기 어렵다.
// 쓰임: 구단에 하는 요청의 수락 확률 · 팬 여론(내 편) · 경기 결과에 따른 팀 분위기 하락 완화 · 라커룸 사건 · 재계약 조건 · 주장 선임
(function (G) {
'use strict';
const C = G.TC, GM = G.TCG;
const { R, clamp } = C;
const HI = C.HI = {};
HI.LV = [null, '팀 리더', '영향력 큰 선수', '영향력 있는 선수', '기타 선수'];
HI.SHORT = [null, '리더', '영향력 큼', '영향력 있음', '기타'];
HI.DESC = [null, '팀에서 가장 영향력이 크고 발언권이 센 핵심 선수', '팀 리더 바로 아래, 라커룸 입지가 탄탄한 주축', '팀에 어느 정도 자리 잡아 중간 수준의 영향력', '들어온 지 얼마 안 됐거나 어린 유망주 등 아직 영향력이 작은 선수'];
const hash = s => { s = String(s); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 10000) / 10000; };
const yearOf = w => w.year;
// 이 구단에 온 해: e[23] = 구단 id, e[24] = 온 해. 처음 계산하는 구단은 나이로 추정, 그 뒤 새로 보이는 선수는 '올해 입단'
function joinYear(w, c, e, seeded) {
  if (e[23] === c.id && e[24] != null) return e[24];
  const age = e[3] || 25, est = seeded ? 0 : Math.min(Math.max(0, age - 18), Math.floor(hash(e[0] + '|' + c.id) * 7));
  e[23] = c.id; e[24] = yearOf(w) - est; return e[24];
}
const cache = new Map();
// 반환: { list: [{ id, n?, me?, e?, sc, lv }], by: { id: lv }, cap: id }
HI.of = function (w, c, S) {
  if (!c || !c.sq) return null;
  const me = S && S.wc && S.car && S.car.club === c.id && S.mode !== 'world' ? S : null;
  const key = (w.cal ? Math.floor(w.cal.d / 30) : yearOf(w)) /* v79: 매주 → 매달 */ + '|' + c.sq.length + '|' + (me ? 'm' + (S.car.years || 0) + ((S.wc.cap && S.wc.cap.club === c.id) ? 'c' : '') : '');
  const hit = cache.get(c.id); if (hit && hit.key === key) return hit.v;
  const prev = hit && hit.v ? hit.v.by : null; // v79: 지난번 계층 — 자리 잡은 선수는 쉽게 밀려나지 않는다
  const seeded = !!(c.his); c.his = 1;
  const sq = c.sq.filter(e => e[0] !== 'ME');
  const ovs = sq.map(e => e[2]).sort((a, b) => a - b), med = ovs.length ? ovs[Math.floor(ovs.length / 2)] : 65, Y = yearOf(w);
  const L = sq.map(e => {
    const age = e[3] || 25, ten = Y - joinYear(w, c, e, seeded), loan = e[7] && e[7] !== c.id ? 1 : 0;
    const q = clamp((e[2] - med) / 7, -1, 1.6), apps = e[11] == null ? 15 : e[11], rt = e[12] ? e[12] / 100 : 0;
    // v79: 근속(최대 7년)·원클럽(이 구단 출신) 비중을 키우고, 시즌 중 출전·평점은 덜 흔들리게
    const home = ten >= 5 && ten >= age - 19 ? .35 : 0;
    let sc = 1.1 * clamp((age - 19) / 11, 0, 1) + 1.9 * clamp(ten / 7, 0, 1) + home + 1.4 * q + .5 * clamp(apps / 26, 0, 1) + .3 * (rt ? clamp((rt - 6.9) / .5, -1, 1) : 0) + (hash(e[0]) - .5) * .5 - loan * 1.2;
    if (prev && prev[String(e[0])] && prev[String(e[0])] <= 3) sc += [0, .45, .35, .2][prev[String(e[0])]];
    const cap = loan ? 3 : age <= 20 ? (q > 1.2 ? 3 : 4) : ten < 1 && age < 28 ? 3 : ten < 1 ? 2 : 1;
    return { id: String(e[0]), e, sc, cap, age, ten };
  });
  if (me) {
    const p = S.p, ss = S.ss, age = p.age, ten = S.car.years || 0, ov = C.effOvr ? C.effOvr(p) : C.ovrOf(p), q = clamp((ov - med) / 7, -1, 1.6);
    const pl = ss && ss.matches ? ss.matches.filter(m => m.played && !['youth', 'nt', 'ntY'].includes(m.comp)) : [], apps = pl.length, rated = pl.filter(m => m.rating), rt = rated.length ? rated.reduce((a, m) => a + m.rating, 0) / rated.length : 0;
    const lastApps = (S.hist[S.hist.length - 1] || {}).total ? S.hist[S.hist.length - 1].total.apps : 0, appsE = Math.max(apps * (38 / Math.max(6, (ss && ss.matches || []).filter(m => m.d <= (w.cal ? w.cal.d : 0) && !['youth', 'nt', 'ntY'].includes(m.comp)).length || 38)), S.hist.length && S.hist[S.hist.length - 1].club === c.id ? lastApps * .7 : 0);
    const capt = S.wc.cap && S.wc.cap.club === c.id ? (S.wc.cap.k === 'full' ? .9 : .45) : S.wc.vcap === c.id ? .35 : 0, mgr = ((S.wc.rel || {}).mgr || {}).v || 0, ld = (S.wc.per || []).includes('leader') ? .3 : 0;
    const yth = (S.hist || []).some(hh => hh.club === c.id && hh.status === 'youth') ? .35 : 0; // 이 구단 유스 출신 (원클럽)
    const loyal = ten >= 2 ? Math.min(.3, (+S.wc.renewN || 0) * .1) : 0; // 재계약으로 남은 선수
    const sc = 1.1 * clamp((age - 19) / 11, 0, 1) + 1.9 * clamp(ten / 7, 0, 1) + yth + loyal + 1.4 * q + .5 * clamp(appsE / 26, 0, 1) + .3 * (rt ? clamp((rt - 6.9) / .5, -1, 1) : 0) + capt + .3 * clamp(mgr, -1, 1) + ld - (S.car.status === 'loan' ? 1.2 : 0) - (S.car.status === 'youth' ? 1 : 0);
    const cap = S.car.status === 'loan' ? 3 : S.car.status === 'youth' ? 4 : age <= 20 ? (q > 1.2 ? 3 : 4) : ten < 1 && age < 28 && !capt ? 3 : ten < 1 && !capt ? 2 : 1;
    L.push({ id: 'ME', me: 1, sc, cap, age, ten });
  }
  L.sort((a, b) => b.sc - a.sc);
  const n = L.length, slots = [0, clamp(Math.round(n * .1), 2, 3), Math.round(n * .18), Math.round(n * .3), 1e9];
  for (const x of L) { let t = x.cap; while (t < 4 && slots[t] <= 0) t++; x.lv = t; slots[t]--; }
  // v79: 내 계층은 한 번에 한 칸씩, 오를 때는 한 달·내려갈 때는 두 달 이상 지나야 바뀐다
  if (me) { const x = L.find(y => y.me), d = w.cal ? w.cal.d : Y * 365, H0 = S.wc.hiLv;
    if (x && H0 && H0.club === c.id && H0.lv) {
      if (x.lv < H0.lv) x.lv = d - H0.d >= 30 ? H0.lv - 1 : H0.lv;
      else if (x.lv > H0.lv) x.lv = d - H0.d >= 60 ? Math.min(4, H0.lv + 1) : H0.lv;
      x.lv = Math.max(x.lv, x.cap);
    }
    if (x && (!H0 || H0.club !== c.id || H0.lv !== x.lv)) S.wc.hiLv = { club: c.id, lv: x.lv, d }; }
  const by = {}; for (const x of L) by[x.id] = x.lv;
  const capX = L.find(x => !x.me && x.lv === 1);
  const v = { list: L, by, cap: capX ? capX.id : null, key };
  cache.set(c.id, { key, v });
  return v;
};
HI.lvOf = (w, c, id, S) => { const H = HI.of(w, c, S); return H ? H.by[String(id)] || 4 : 4; };
HI.me = S => { if (!S || !S.wc || !S.car || !S.car.club) return 4; const c = S.w.clubs[S.car.club]; if (!c || !c.sq) return 4; return HI.lvOf(S.w, c, 'ME', S); };
// 요청·협상에 쓰는 보정 (로짓 단위): 리더 +.9 · 영향력 큼 +.45 · 있음 0 · 기타 −.35
HI.bonus = S => [0, .9, .45, 0, -.35][HI.me(S)];
// 경기 뒤 팀 분위기: 리더가 많을수록 결과가 나빠도 덜 흔들린다 (관전 모드 경기도 같다)
HI.damp = (w, c) => { const H = HI.of(w, c); if (!H) return 1; const n = H.list.filter(x => x.lv === 1 && !(x.e && x.e[14] && w.cal && x.e[14] > w.cal.d)).length; return 1 - .08 * Math.min(3, n); };

// ---------- 효과 연결 ----------
const WC = C.WC;
if (WC) {
  // 팬 여론: 내 구단 팬이 나에게서 등을 돌릴 때, 계층이 높을수록 덜 돌아선다 (팬이 내 편을 든다)
  const fv0 = WC.fansV;
  if (fv0) WC.fansV = function (S, dv, club) { if (dv < 0 && S && S.wc && (!club || club === S.car.club)) dv *= [1, .55, .72, .92, 1][HI.me(S)]; return fv0.apply(this, [S, dv].concat([].slice.call(arguments, 2))); };
  // 주장 선임: AI 주장은 팀 리더 중 1순위, 감독의 주장 제안은 계층이 높을수록 자주
  const ST = C.WCS;
  if (ST && ST.capHolder) { const ch0 = ST.capHolder; ST.capHolder = function (S) { const c = S.w.clubs[S.car.club], H = c ? HI.of(S.w, c, S) : null; if (H && H.cap) { const x = H.list.find(y => y.id === H.cap); if (x && x.e) return { e: x.e, n: C.pName(S.w, x.e) }; } return ch0(S); }; }
  if (WC.WEV && WC.WEV.capOffer) { const E = WC.WEV.capOffer, w0 = E.w; E.w = S => { const v = typeof w0 === 'function' ? w0(S) : w0; return v ? v * [0, 1.6, 1, .35, 0][HI.me(S)] : 0; }; }
}
if (C.NEG && C.NEG.renewWage) { const rw0 = C.NEG.renewWage; C.NEG.renewWage = function (S) { const v = rw0.apply(this, arguments); return S && S.wc ? Math.round(v * (1 + [0, .06, .03, 0, -.02][HI.me(S)]) / 100) * 100 : v; }; }

// ---------- 라커룸 사건 ----------
if (WC && WC.WEV) {
  const WEV = WC.WEV, ST = C.WCS || {};
  const O = (p, chip, good, eff, text, wc) => ({ p, chip, good, eff: eff || {}, text, wc });
  const has = (S, k) => !!(S.wc && S.wc.per && S.wc.per.includes(k));
  const lead = (S, same) => { const c = S.w.clubs[S.car.club], H = c ? HI.of(S.w, c, S) : null; if (!H) return null; const G = { GK: 'G', CB: 'D', LB: 'D', RB: 'D', CDM: 'M', CM: 'M', CAM: 'M', LW: 'A', RW: 'A', LM: 'A', RM: 'A', ST: 'A' }; const L = H.list.filter(x => !x.me && x.lv === 1 && x.e && (!same || G[x.e[1]] === G[S.p.pos])); return L.length ? L[Math.floor(R() * L.length)] : null; };
  const first = S => S.car.status === 'first' && S.ss;
  // 팀 리더가 어린 나를 챙긴다
  WEV.hierMentor = { w: S => first(S) && HI.me(S) >= 3 && S.p.age <= 23 && S.wc.hmY !== S.w.year ? .5 : 0, build: S => { const L = lead(S, true) || lead(S); if (!L) return null; S.wc.hmY = S.w.year; const n = C.pName(S.w, L.e);
    return { e: L.e, title: `${n}의 조언`, desc: `팀 리더 ${n}(${L.e[3]}세)이(가) 훈련이 끝난 뒤 따로 이야기를 나누자고 합니다. 라커룸에서 말발이 가장 센 선수 중 한 명입니다.`, icon: 'mentor', opts: [
      { label: '귀 기울여 듣는다', desc: '배울 건 배운다', out: [O(.8, `${n}이(가) 나를 챙기기 시작했다`, 1, { form: 1, formWhy: '리더의 조언' }, '동료들 사이에서 입지가 조금 단단해집니다.', { mates: .05, mate: { k: 'friend', v: .2 }, lean: { humble: .3 } }), O(1, '좋은 이야기였다', 0, {}, null, { mates: .02 })] },
      { label: '정중히 사양한다', desc: '내 방식이 있다', out: [O(1, `${n}이(가) 조금 서운해했다`, 0, {}, null, { mates: -.02, lean: { free: .2 } })] }] }; } };
  // 낮은 계층인데 리더와 부딪힌다 (승부욕·자유로운 영혼일수록)
  WEV.hierClash = { w: S => first(S) && HI.me(S) >= 3 && ['key', 'starter', 'rotation'].includes(S.ss.role) ? (has(S, 'comp') || has(S, 'free') ? .45 : .15) : 0, build: S => { const L = lead(S, true) || lead(S); if (!L) return null; const n = C.pName(S.w, L.e);
    return { e: L.e, title: `${n}과(와) 언쟁`, desc: `훈련 중 압박 강도를 두고 팀 리더 ${n}이(가) 공개적으로 나를 지적했습니다. 동료들이 지켜보고 있습니다.`, icon: 'feud', opts: [
      { label: '받아들인다', desc: '리더의 말이니 따른다', out: [O(1, '분위기는 금방 가라앉았다', 0, {}, '리더의 신뢰를 조금 얻었습니다.', { mates: .03, lean: { humble: .3 } })] },
      { label: '맞받아친다', desc: '물러서지 않는다', out: [O(.3, '오히려 존중을 얻었다', 1, { form: 1, formWhy: '자존심' }, null, { mates: .02, lean: { comp: .4 } }), O(1, `${n} 편에 선 동료가 많았다`, -1, { form: -1, formWhy: '라커룸 갈등' }, '리더와 사이가 틀어지면 동료 관계가 나빠지고 감독도 신경을 씁니다.', { mates: -.07, mgr: -.03, mate: { k: 'rival', v: .3 }, lean: { comp: .4 } })] },
      { label: '감독에게 말한다', desc: '공식적으로 정리한다', out: [O(.45, '감독이 둘을 불러 정리했다', 0, {}, null, { mgr: .02, mates: -.02 }), O(1, '고자질로 보였다', -1, {}, null, { mates: -.06 })] }] }; } };
  // 내가 리더: 선수단이 대신 말해 달라고 한다
  WEV.hierVoice = { w: S => first(S) && HI.me(S) <= 2 && S.wc.hvY !== S.w.year ? (HI.me(S) === 1 ? .55 : .25) : 0, build: S => { S.wc.hvY = S.w.year; const topic = ['원정 일정이 너무 빡빡하다', '훈련 강도를 조절해 달라', '보너스 지급이 늦다', '젊은 선수들의 출전 기회'][Math.floor(R() * 4)];
    return { title: '선수단의 부탁', desc: `동료들이 "${topic}"는 이야기를 감독에게 대신 전해 달라고 합니다. 팀 안에서 말에 무게가 있는 선수라서입니다.`, icon: 'band', opts: [
      { label: '선수단을 대표해 말한다', desc: '리더의 몫', out: [O(.6, '감독이 받아들였다', 1, {}, '선수단 안 위상이 더 단단해집니다.', { mates: .06, mgr: .01, fans: .02, lean: { leader: .4 } }), O(1, '감독이 불편해했다', 0, {}, null, { mates: .04, mgr: -.05, lean: { leader: .3 } })] },
      { label: '내 일에 집중한다', desc: '나서지 않는다', out: [O(1, '동료들이 조금 실망했다', 0, {}, null, { mates: -.04 })] }] }; } };
}
// 계층 변화 알림 (매달 1일 확인)
if (C.WCL && C.WCL.month) { const m0 = C.WCL.month; C.WCL.month = function (S) { const r = m0.apply(this, arguments); try { if (S.wc && S.car && S.car.club && S.mode !== 'world') { const lv = HI.me(S), k = S.car.club + ':' + lv, old = S.wc.hiK; S.wc.hiK = k; if (old && old.split(':')[0] === S.car.club) { const o = +old.split(':')[1]; if (o !== lv && C.WC.note) { C.WC.note(S, `팀 내 계층: ${HI.LV[o]} → ${HI.LV[lv]}`, lv < o ? 1 : -1); if (lv === 1 && C.WCS && C.WCS.feed) C.WCS.feed(S, 'media', `${S.p.name}, 라커룸의 새 리더로`, 1, null, false); } } } } catch (e) { console.error(e); } return r; }; }
})(typeof window !== 'undefined' ? window : globalThis);
