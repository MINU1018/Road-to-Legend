// Road to Legend — 내 구단 (v53): 구단 현황 · 감독·구단에 요청 보내기 · 포지션별 선수층 · 팀 데이터(데이터센터)
// 요청: 그 자리에서 답하는 것(출전 시간·포지션·등번호·불만 표출)과, 며칠 검토 뒤 알림으로 답하는 것(재계약·이적·임대·포지션 보강)
// 포지션 보강을 받아들이면 이적시장이 열려 있을 때 실제로 그 포지션 선수를 데려온다 (닫혀 있으면 다음 이적시장 첫날).
// 보강을 거절당한 뒤 120일 안에 불만을 드러내면 불이익이 없다
(function (G) {
const C = G.TC, U = G.TCUI, h = U.h;
const S = () => U.S();
const R = () => Math.random(), clamp = (x, a, b) => Math.max(a, Math.min(b, x));
const sig = x => 1 / (1 + Math.exp(-x));
const toast = (t, ms) => U.toast && U.toast(t, ms);
const GRP = p => { p = String(p || ''); return p === 'GK' ? 'G' : /^(CB|LB|RB|LWB|RWB)$/.test(p) ? 'D' : /^(CDM|CM|CAM)$/.test(p) ? 'M' : 'A'; };
const GRPN = { G: '골키퍼', D: '수비', M: '미드필드', A: '공격' };
const NEED = { G: 1, D: 4, M: 3, A: 3 };
const SUB = { CB: '센터백', FB: '풀백', DM: '수비형 미드', CM: '중앙 미드', AM: '공격형 미드', W: '윙어', ST: '스트라이커', GK: '골키퍼' };
const SUBOF = p => p === 'GK' ? 'GK' : p === 'CB' ? 'CB' : /^(LB|RB|LWB|RWB)$/.test(p) ? 'FB' : p === 'CDM' ? 'DM' : p === 'CM' ? 'CM' : p === 'CAM' ? 'AM' : /^(LW|RW|LM|RM)$/.test(p) ? 'W' : 'ST';
const SUBPOS = { GK: ['GK'], CB: ['CB'], FB: ['LB', 'RB', 'LWB', 'RWB'], DM: ['CDM'], CM: ['CM'], AM: ['CAM'], W: ['LW', 'RW', 'LM', 'RM'], ST: ['ST'] };
const NEAR = { ST: ['LW', 'RW', 'CAM'], LW: ['RW', 'LM', 'ST', 'CAM'], RW: ['LW', 'RM', 'ST', 'CAM'], CAM: ['CM', 'ST', 'LW', 'RW'], CM: ['CDM', 'CAM'], CDM: ['CM', 'CB'], LM: ['LW', 'LB', 'CM'], RM: ['RW', 'RB', 'CM'], LB: ['LWB', 'RB', 'CB', 'LM'], RB: ['RWB', 'LB', 'CB', 'RM'], LWB: ['LB', 'LM'], RWB: ['RB', 'RM'], CB: ['CDM', 'LB', 'RB'], GK: [] };
// 요청 종류: to = 누구에게 · cd = 다시 보낼 수 있을 때까지(일) · wait = 검토 기간(일, 없으면 즉시)
const REQ = {
  mins: { to: '감독', l: '출전 시간 요구', d: '더 많은 선발 기회를 달라고 한다', cd: 21 },
  pos: { to: '감독', l: '포지션 변경 상담', d: '다른 자리에서 뛰고 싶다고 말한다', cd: 60 },
  vent: { to: '감독', l: '불만 표출', d: '쌓인 불만을 털어놓는다 (정당한 이유가 없으면 관계가 나빠진다)', cd: 14 },
  renew: { to: '구단', l: '재계약·처우 개선', d: '계약 연장과 연봉 인상을 요청한다', cd: 120, wait: [3, 7] },
  sign: { to: '구단', l: '포지션 보강 요청', d: '약한 포지션에 선수를 데려와 달라고 한다', cd: 45, wait: [4, 9] },
  move: { to: '구단', l: '이적 요청', d: '다음 이적시장에서 떠나고 싶다고 알린다', cd: 90, wait: [3, 6] },
  loan: { to: '구단', l: '임대 요청', d: '경기에 뛰려고 임대를 떠나고 싶다', cd: 90, wait: [2, 5], ok: s => s.p.age <= 25 },
  num: { to: '구단', l: '등번호 변경', d: '원하는 등번호를 요청한다', cd: 180 }
};
U.CLUBREQ = REQ;
const RQ = s => { const w = s.wc; if (!w.req) w.req = { log: [], last: {}, grace: [], sign: null, n: 0 }; return w.req; };
const today = s => s.w.cal ? s.w.cal.d : 0;
const clubOf = s => s.w.clubs[s.car.club];
const mgrRel = s => (s.wc.rel && s.wc.rel.mgr) || null;
const noteS = (s, t, v) => { if (C.WC && C.WC.note) C.WC.note(s, t, v || 0); };
// 선수층: 포지션 묶음별 상위 선수
const HB = s => (C.HI && s && s.wc ? C.HI.bonus(s) : 0); // v73: 팀 내 계층이 높을수록 요청이 잘 받아들여진다
function depth(s) {
  const c = clubOf(s); if (!c || !c.sq) return null;
  const out = {}; for (const g of ['G', 'D', 'M', 'A']) out[g] = [];
  for (const e of c.sq) { if (e[7] && e[7] !== c.id && false) continue; const id = String(e[0]), pos = id === 'ME' ? s.p.pos : e[1], ovr = id === 'ME' ? C.ovrOf(s.p) : e[2]; out[GRP(pos)].push({ id, pos, ovr, age: id === 'ME' ? s.p.age : e[3], inj: e[14] && s.w.cal && e[14] > s.w.cal.d }); }
  if (!c.sq.some(e => String(e[0]) === 'ME')) out[GRP(s.p.pos)].push({ id: 'ME', pos: s.p.pos, ovr: C.ovrOf(s.p), age: s.p.age, inj: s.ss && s.ss.inj > 0 }); // 내 선수 (구단 명단에 없을 때)
  const res = {};
  for (const g in out) { const L = out[g].sort((a, b) => b.ovr - a.ovr), top = L.slice(0, NEED[g]); const avg = top.length ? top.reduce((a, x) => a + x.ovr, 0) / top.length : 0;
    res[g] = { list: L, avg, gap: (c.str || 70) - avg, thin: L.length < NEED[g] + (g === 'G' ? 1 : 2) }; }
  return res;
}
U.clubDepth = depth;
const cdLeft = (s, k) => { const q = RQ(s), d = q.last[k]; return d == null ? 0 : Math.max(0, d + REQ[k].cd - today(s)); };
const pendOf = (s, k) => RQ(s).log.find(x => x.k === k && x.st === 'pend');
function logReq(s, k, extra) { const q = RQ(s), it = Object.assign({ id: ++q.n, k, d: today(s), st: 'pend', club: s.car.club }, extra || {}); q.log.unshift(it); if (q.log.length > 40) q.log.length = 40; q.last[k] = today(s); return it; }
function resolve(s, it, st, res) { it.st = st; it.res = res; it.rd = today(s); noteS(s, `${REQ[it.k].to}: ${res}`, st === 'ok' ? 1 : st === 'no' ? -1 : 0); U.save && U.save(); }
// 최근 폼·처지
function situation(s) {
  const ss = s.ss, sel = (s.wc.sel || []).slice(-6), starts = sel.filter(x => x === 'S').length;
  const rs = ss ? ss.matches.filter(m => m.played && m.rating).slice(-6) : [], rt = rs.length ? rs.reduce((a, m) => a + m.rating, 0) / rs.length : 6.6;
  const dp = depth(s), g = GRP(s.p.pos), L = dp ? dp[g].list.filter(x => x.id !== 'ME') : [], rival = L[0];
  return { role: ss ? ss.role : null, starts, n: sel.length, rt, rival, me: C.ovrOf(s.p) + (C.perfEdge ? C.perfEdge(s, clubOf(s)) : 0), mgr: mgrRel(s), trust: s.car.trust }; // v60: 활약도 OVR만큼 친다
}
// ---------- 즉시 답하는 요청 ----------
function doMins(s) {
  const x = situation(s), M = x.mgr;
  if (['key', 'starter'].includes(x.role) && x.starts >= 4) return ['cond', '"지금도 충분히 기회를 받고 있다. 이대로 계속 보여 줘라." (이미 주전급이라 따로 약속할 것이 없습니다 · 불이익 없음)'];
  const gap = x.rival ? (x.me - x.rival.ovr) / 3 : .5;
  const p = clamp(sig(gap + (M ? M.v * 1.6 : 0) + (x.rt - 6.75) * 1.5 + (x.trust - 50) / 40 - .2 + HB(s)), .06, .9);
  if (R() < p) { s.ss.chance = Math.max(s.ss.chance || 0, 2 + (R() < .4 ? 1 : 0)); s.wc.rb = (s.wc.rb || 0) + .3; if (C.updateRole) C.updateRole(s); RQ(s).promise = { d: today(s), n: s.ss.chance, k: 'mins' }; return ['ok', `"알겠다. 다음 ${s.ss.chance}경기는 선발로 기회를 주겠다."`]; }
  if (R() < .5) { if (C.WC.mgrV) C.WC.mgrV(s, -.04); return ['no', `"${x.rival ? C.MD.nameOf(x.rival.id) + '이(가) 지금 더 낫다.' : '지금은 바꿀 생각이 없다.'} 훈련에서 증명해라."`]; }
  // v73: 조건부 = 실제 조건. 5주 안에 나온 경기(교체 포함)에서 평점 기준을 두 번 넘기면 선발 기회 — 경기마다 확인하고 결과를 알림으로
  const need = Math.round(clamp(6.9 + (x.rival ? (x.rival.ovr - x.me) * .03 : 0) - (M ? M.v * .3 : 0), 6.7, 7.4) * 10) / 10;
  RQ(s).cond = { k: 'mins', d: today(s), until: today(s) + 35, need, n: 2, got: 0, club: s.car.club };
  return ['cond', `"훈련에서 보여 주는 걸로는 부족하다. 앞으로 5주 동안 나오는 경기에서 평점 ${need.toFixed(1)} 이상을 두 번 보여 주면 선발로 쓰겠다." (조건 진행은 이 화면과 알림으로 확인)`];
}
function doPos(s, pos) {
  const dp = depth(s), g = GRP(pos), x = situation(s), M = x.mgr;
  const need = dp ? clamp(dp[g].gap / 6 + (dp[g].thin ? .4 : 0), -.6, 1) : 0;
  const fitPen = (C.SLOT && C.SLOT[pos] === C.SLOT[s.p.pos]) ? .3 : 0;
  const p = clamp(sig(need * 1.4 + (M ? M.v * 1.2 : 0) + fitPen - .5 + HB(s)), .08, .85);
  if (R() < p) { s.p.prevPos = s.p.pos; s.p.pos = pos; if (C.updateRole) C.updateRole(s); return ['ok', `"좋다. 앞으로 ${pos}로 써 보겠다."`]; }
  return ['no', `"지금 팀 사정상 ${s.p.pos} 자리가 더 필요하다."`];
}
function doNum(s, num) {
  num = Math.round(+num); if (!(num >= 1 && num <= 99)) return ['no', '등번호는 1~99 사이만 쓸 수 있다.'];
  if (num === s.p.num) return ['cond', '이미 그 번호를 달고 있다.'];
  const star = [7, 9, 10, 11].includes(num), p = clamp(.62 + (s.p.rep || 40) / 200 - (star ? .35 : 0) + ((C.TX && s.wc ? C.TX.ctOf(s) : s.car.trust) - 50) / 120 + .12 * HB(s), .1, .95);
  if (R() < p) { s.p.num = num; return ['ok', `다음 경기부터 ${num}번을 단다.`]; }
  return ['no', `${num}번은 지금 다른 선수가 쓰고 있어 바꿀 수 없다고 한다.`];
}
function doVent(s) {
  const q = RQ(s), d = today(s), x = situation(s);
  const g = q.grace.find(z => d - z.d <= 120);
  const pr = q.promise && q.promise.d >= d - 40 && x.starts < Math.min(2, q.promise.n) && s.ss && !(s.ss.chance > 0);
  const benched = x.n >= 4 && x.starts <= 1 && x.rt >= 6.7;
  if (g) { q.grace.splice(q.grace.indexOf(g), 1); if (R() < .5 && C.WC.mgrV) C.WC.mgrV(s, .03); return ['ok', `"보강 요청을 들어주지 못한 건 미안하게 생각한다." (보강 거절에 대한 불만 · 불이익 없음)`]; }
  if (pr) { q.promise = null; s.ss.chance = Math.max(s.ss.chance || 0, 2); return ['ok', '"약속을 지키지 못했다. 다음 두 경기는 꼭 선발이다." (정당한 불만 · 불이익 없음)']; }
  if (benched) { s.ss.chance = Math.max(s.ss.chance || 0, 1); return ['cond', '"평점이 좋은데 기회가 적었던 건 인정한다. 다음 경기에 기회를 주겠다." (불이익 없음)']; }
  if (C.WC.mgrV) C.WC.mgrV(s, -.12); s.car.trust = clamp(s.car.trust - 3, 0, 100);
  return ['no', '"불만부터 늘어놓기 전에 경기장에서 보여 줘라." (이유 없는 불만 · 감독과의 관계가 나빠졌다)'];
}
// ---------- 검토 뒤 답하는 요청 ----------
function decideRenew(s, it) {
  if (s.car.status !== 'first') return resolve(s, it, 'no', '지금 계약 형태에서는 재계약을 논의할 수 없다고 한다.');
  if (it.club && it.club !== s.car.club) return resolve(s, it, 'no', '이제 그 구단 소속이 아니어서 요청이 정리됐다.');
  // v60: 재계약할 이유가 있어야 한다 (계약 2년 이하·위상 상승·몸값 급등) — 이유 없이 반복하면 거절
  const why = C.NEG && C.NEG.renewWhy ? C.NEG.renewWhy(s, 'req') : '요청';
  if (!why) { if (C.TX) C.TX.ctV(s, -2); return resolve(s, it, 'no', '재계약 요청을 거절했다 · "얼마 전에 계약했다. 지금은 바꿀 이유가 없다"'); }
  let r = null; try { r = C.askRenewal(s); } catch (e) { r = null; }
  if (r && r.ok && C.NEG && C.NEG.renewOffer) { const ng = C.WC && C.WC.agA ? C.WC.agA(s, 'neg') : 0, wage = Math.round(C.NEG.renewWage(s) * (1 + .02 * ng) / 100) * 100;
    C.NEG.renewOffer(s, { wage, years: Math.max(r.years, s.car.contract - s.w.year + 2), why: `내 요청 · ${why}`, src: 'req', exp: 21 });
    return resolve(s, it, 'ok', `재계약 제안이 왔다 — 이적센터에서 협상할 수 있다 (${why})`); }
  if (C.TX) C.TX.ctV(s, -2); else s.car.trust = clamp(s.car.trust - 2, 0, 100);
  resolve(s, it, 'no', `재계약 요청을 거절했다 · ${r ? r.why : '지금은 논의할 때가 아니다'}`);
}
function decideMove(s, it, loan) {
  if (!loan && C.TX && C.TX.talkQ) C.TX.talkQ(s, 'leaveTalk', {}); // v79.9: 떠나겠다고 하면 감독이 면담을 청한다
  const x = situation(s), c = clubOf(s), lowRole = ['backup', 'reserve'].includes(x.role), key = x.role === 'key';
  const p = clamp((lowRole ? .78 : key ? .2 : .45) + (x.me < (c.str || 70) - 3 ? .15 : 0) - (s.car.contract - s.w.year >= 3 ? .1 : 0) + .08 * HB(s), .08, .92);
  if (R() < p) { if (loan) s.flags.loanReq = 1; else s.flags.transferReq = 1; return resolve(s, it, 'ok', loan ? '임대를 허락했다 · 다음 이적시장에서 임대 제안을 받는다' : '이적 요청을 받아들였다 · 다음 이적시장에서 제안을 받는다'); }
  if (C.WC.mgrV) C.WC.mgrV(s, loan ? -.03 : -.08); if (C.TX) C.TX.ctV(s, loan ? -2 : -6); else s.car.trust = clamp(s.car.trust - (loan ? 2 : 6), 0, 100);
  resolve(s, it, 'no', loan ? '임대 요청을 거절했다 · "여기서 경쟁해라"' : '이적 요청을 거절했다 · "너는 우리 계획에 있다"');
}
function decideSign(s, it) {
  const dp = depth(s), c = clubOf(s), sub = it.sub, g = GRP(SUBPOS[sub][0]), x = situation(s);
  const weak = dp ? clamp(dp[g].gap / 5 + (dp[g].thin ? .5 : 0), -.8, 1.2) : 0;
  const cash = clamp(((c.cash || 0) / Math.max(1, c.rev || 5e7)) * .8, -.4, .6);
  const p = clamp(sig(weak * 1.5 + cash + (x.role === 'key' ? .5 : x.role === 'starter' ? .2 : -.3) + ((C.TX && s.wc ? C.TX.ctOf(s) : s.car.trust) - 50) / 35 - .4 + HB(s)), .06, .9);
  if (R() < p) {
    RQ(s).sign = { sub, d: today(s), id: it.id };
    resolve(s, it, 'ok', `${SUB[sub]} 보강 요청을 받아들였다 · ${C.txWindowAt(today(s)) ? '지금 이적시장에서 영입을 추진한다' : '다음 이적시장에서 영입한다'}`);
    trySign(s);
    return;
  }
  RQ(s).grace.push({ d: today(s), sub });
  resolve(s, it, 'no', `${SUB[sub]} 보강 요청을 거절했다 · "지금 선수들로 충분하다" (이 일로 불만을 드러내도 불이익 없음)`);
}
// 실제 영입: 이적시장이 열려 있을 때
function trySign(s) {
  const q = RQ(s), rq = q.sign; if (!rq) return false;
  const d = today(s), tw = C.txWindowAt(d); if (!tw) return false;
  const w = s.w, to = clubOf(s); if (!to || !to.sq) return false;
  const want = SUBPOS[rq.sub], dp = depth(s), g = GRP(want[0]);
  const floor = dp && dp[g].list.filter(x => x.id !== 'ME').length ? Math.max(dp[g].avg - 2, (to.str || 70) - 6) : (to.str || 70) - 6;
  const cands = [];
  for (const id in w.clubs) { const c = w.clubs[id]; if (!c || c === to || c.lite || !c.sq || c.parent) continue;
    for (const e of c.sq) { if (String(e[0]) === 'ME' || e[7] || (e[14] && e[14] > d) || !want.includes(e[1])) continue;
      if (e[2] < floor || e[2] > (to.str || 70) + 5 || e[3] > 31 || e[3] < 19) continue;
      const nat = c.lg && w.lg[c.lg] ? w.lg[c.lg].nation : c.nat;
      const fee = C.aiFee(e[2], e[3], nat, Math.max(1, e[6] || 2)) * (C.vfOf ? C.vfOf(w, e[0]) : 1);
      if (fee > Math.max((to.cash || 0) * .7, (to.rev || 5e7) * .5)) continue;
      if ((c.str || 60) > (to.str || 70) + 4) continue; // 더 큰 구단의 선수는 데려오기 어렵다
      cands.push([e, c, fee, e[2] - fee / 2e7 + R() * 3]); } }
  if (!cands.length) { if (d >= tw.d1) { q.sign = null; resolve(s, { k: 'sign', st: 'pend' }, 'no', `${SUB[rq.sub]} 보강을 추진했지만 맞는 선수를 데려오지 못했다 (이 일로 불만을 드러내도 불이익 없음)`); q.grace.push({ d, sub: rq.sub }); } return false; }
  cands.sort((a, b) => b[3] - a[3]);
  const [e, from, fee] = cands[Math.floor(R() * Math.min(3, cands.length))];
  from.sq.splice(from.sq.indexOf(e), 1); to.sq.push(e);
  e[6] = C.ctFor ? C.ctFor(e[3]) : 3; e[22] = from.id; e[21] = tw.kind === 'winter' ? w.year * 2 + 1 : w.year * 2 + 2;
  to.cash = (to.cash || 0) - fee; from.cash = (from.cash || 0) + fee;
  // 이적 기록 (이적시장 화면·선수 경력)
  try { const lbl = tw.kind === 'winter' ? C.wLabel(w.year) + 'w' : (w.txKeys || []).filter(k => !/w$/.test(k)).pop(); const rows = lbl && w.txPending && w.txPending[lbl];
    if (rows) rows.push([String(e[0]), from.id, to.id, 'buy', Math.round(fee / 1e4), e[2], e[3], e[8] || 0, e[6], null, d, 'rq']);
    w.ps = w.ps || {}; const P = w.ps[e[0]] || (w.ps[e[0]] = { n: C.pName(w, e), nat: e[5], pos: e[1], h: '', c0: [from.id, ''] }); P.mv = (P.mv || '') + `${d},buy,${from.id},${to.id},${Math.round(fee / 1e4)};`; C.psDirty = true; C.psGen = (C.psGen || 0) + 1;
  } catch (er) { console.error(er); }
  q.sign = null;
  const nm = C.pName ? C.pName(w, e) : String(e[0]);
  const it = q.log.find(x => x.id === rq.id); if (it) it.done = { pid: String(e[0]), from: from.id, fee };
  noteS(s, `구단이 요청한 ${SUB[rq.sub]} 보강: ${nm} 영입 (${from.name}, ${C.fmtEUR(fee)})`, 1);
  if (C.WC.mgrV) C.WC.mgrV(s, .03);
  toast(`요청한 ${SUB[rq.sub]} 보강 · ${nm} 영입`, 2600);
  return true;
}
// 날마다 (진행 중): 검토가 끝난 요청에 답하고, 보강 영입을 시도한다
U.clubReqDay = function (d) {
  const s = S(); if (!s || !s.wc) return;
  // v55: 스쿼드 외로 거의 뛰지 못하면, 이적시장이 열렸을 때 구단이 임대를 추진한다
  { const ss = s.ss, tw = C.txWindowAt ? C.txWindowAt(d) : null;
    if (ss && tw && ss.role === 'reserve' && s.car.status === 'first' && !s.flags.loanReq && s.wc.loanPush !== ss.label + tw.kind) {
      const done = ss.matches.filter(m => m.d != null && m.d <= d && !['nt', 'ntY', 'youth'].includes(m.comp)), apps = done.filter(m => m.played).length;
      if (done.length >= 8 && apps / done.length < .2) { s.wc.loanPush = ss.label + tw.kind; s.flags.loanReq = 1; if (C.WC && C.WC.note) C.WC.note(s, '구단이 출전 기회를 위해 임대 이적을 추진한다', 0); if (C.news) C.news(s, `${s.w.clubs[s.car.club].name}, ${s.p.name}의 임대 이적 추진`, 'info', true); try { const wn = tw.kind === 'winter', L = (C.genOffers(s, wn ? 'winter' : 'summer') || []).filter(o => o.type === 'loan').slice(0, 2); if (L.length) { if (wn) { s.winterOffers = (s.winterOffers || []).concat(L.filter(o => !(s.winterOffers || []).some(y => y.club === o.club))); C.WC.markOffers(s, s.winterOffers, 'winter'); } else { s.offers = (s.offers || []).concat(L.filter(o => !(s.offers || []).some(y => y.club === o.club))); C.WC.markOffers(s, s.offers, 'summer'); } } } catch (e) { console.error(e); }
        toast('구단이 임대 이적을 추진합니다. 임대 제안을 확인해 보세요.', 3200); } } }
  if (!s.wc.req) return;
  const q = s.wc.req;
  for (const it of q.log) {
    if (it.st === 'pend' && it.due != null && d >= it.due) {
      try { if (it.k === 'renew') decideRenew(s, it); else if (it.k === 'move') decideMove(s, it, false); else if (it.k === 'loan') decideMove(s, it, true); else if (it.k === 'sign') decideSign(s, it); } catch (e) { console.error(e); it.st = 'no'; it.res = '답을 받지 못했다'; }
    }
    if (it.st === 'offer' && it.offer && d > it.offer.exp) { it.st = 'no'; it.res = '재계약 제안 기한이 지나 없던 일이 됐다'; }
    // v60: 다른 구단으로 옮긴 뒤에는 예전 구단의 요청·제안이 남지 않는다
    if ((it.st === 'offer' || it.st === 'pend') && ((it.club && it.club !== s.car.club) || (!it.club && s.wc.moved && s.wc.moved.d > it.d))) { it.st = 'no'; it.res = '구단을 옮겨 정리됐다'; }
  }
  if (q.sign) { const tw = C.txWindowAt(d); if (tw) trySign(s); }
};
U.clubOffers = () => { const s = S(); return s && s.wc && s.wc.req ? s.wc.req.log.filter(x => x.st === 'offer') : []; };
function answerOffer(s, it, yes) {
  if (yes && ((it.club && it.club !== s.car.club) || (!it.club && s.wc.moved && s.wc.moved.d > it.d) || s.car.status !== 'first')) { it.st = 'no'; it.res = '구단을 옮겨 무효가 됐다'; U.save && U.save(); U.stay && U.stay(); return; } // v60
  if (yes) { const o = it.offer; s.car.contract = s.w.year + o.years - 1; s.car.wage = o.wage; s.car.trust = clamp(s.car.trust + 2, 0, 100); if (C.TX) C.TX.ctV(s, o.def ? 6 : 5); it.st = 'ok'; it.res = `재계약 · ${s.car.contract + 1}년 6월까지 · 주급 ${C.fmtEUR(o.wage)}`; noteS(s, `재계약 서명 (${s.car.contract + 1}년 6월까지)`, 1); }
  else { it.st = 'no'; it.res = '재계약 제안을 거절했다'; if (C.TX) C.TX.ctV(s, -4); else s.car.trust = clamp(s.car.trust - 2, 0, 100); }
  U.save && U.save(); U.stay && U.stay();
}
// 요청 보내기
function send(k, arg) {
  const s = S(), r = REQ[k]; if (!s.wc || !s.ss) { toast('시즌 중에만 요청할 수 있습니다.'); return; }
  if (cdLeft(s, k) > 0) { toast(`${cdLeft(s, k)}일 뒤에 다시 요청할 수 있습니다.`); return; }
  if (r.wait) {
    if (pendOf(s, k)) { toast('이미 검토 중인 요청이 있습니다.'); return; }
    const it = logReq(s, k, { due: today(s) + r.wait[0] + Math.floor(R() * (r.wait[1] - r.wait[0] + 1)) });
    if (k === 'sign') it.sub = arg;
    noteS(s, `${r.to}에 ${r.l}${k === 'sign' ? ` (${SUB[arg]})` : ''} · 며칠 안에 답이 온다`, 0);
    U.save && U.save(); U.stay && U.stay(); toast('요청을 보냈습니다. 며칠 안에 알림으로 답이 옵니다.', 2200); return;
  }
  const it = logReq(s, k, k === 'pos' ? { sub: arg } : k === 'num' ? { sub: arg } : null);
  let res; try { res = k === 'mins' ? doMins(s) : k === 'pos' ? doPos(s, arg) : k === 'num' ? doNum(s, arg) : doVent(s); } catch (e) { console.error(e); res = ['no', '답을 받지 못했다']; }
  resolve(s, it, res[0], res[1]);
  U.stay && U.stay();
  U.overlay(close => [h('div', { class: 'head' }, h('div', { class: 'lbl' }, `${r.to}의 답`), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, r.l)),
    h('div', { class: 'body', style: { display: 'grid', gap: '12px' } }, h('div', { class: 'result ' + (res[0] === 'ok' ? 'pos' : res[0] === 'no' ? 'neg' : 'neu') }, h('b', null, { ok: '받아들였다', no: '거절했다', cond: '조건부' }[res[0]]), h('span', null, res[1])),
      h('button', { class: 'btn', onclick: () => close() }, '확인'))], { clickClose: true });
}
function chooser(k) {
  const s = S(), r = REQ[k];
  if (k === 'sign') {
    const dp = depth(s);
    return U.overlay(close => [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '구단에 요청'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, '어느 포지션을 보강할까요?')),
      h('div', { class: 'body cqgrid' }, ...Object.keys(SUB).map(sub => { const g = GRP(SUBPOS[sub][0]), x = dp && dp[g], list = x ? x.list.filter(p => SUBPOS[sub].includes(p.pos)) : [];
        return h('button', { class: 'opt', onclick: () => { close(); send('sign', sub); } }, h('div', { class: 't' }, SUB[sub]), h('div', { class: 'd' }, `${list.length}명${list[0] ? ` · 최고 OVR ${list[0].ovr}` : ''}${x && x.gap > 3 ? ' · 보강 필요' : ''}`)); }))], { clickClose: true });
  }
  if (k === 'pos') {
    const opts = (NEAR[s.p.pos] || []);
    return U.overlay(close => [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '감독과 상담'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, `지금 ${s.p.pos} · 어디서 뛰고 싶나요?`)),
      h('div', { class: 'body cqgrid' }, ...(opts.length ? opts.map(p => h('button', { class: 'opt', onclick: () => { close(); send('pos', p); } }, h('div', { class: 't' }, p), h('div', { class: 'd' }, '가까운 자리'))) : [h('div', { class: 'empty' }, '바꿀 수 있는 가까운 자리가 없습니다.')]))], { clickClose: true });
  }
  if (k === 'num') {
    const inp = h('input', { type: 'number', min: '1', max: '99', value: String(s.p.num || 9), class: 'wsel', style: { width: '90px' } });
    return U.overlay(close => [h('div', { class: 'head' }, h('div', { class: 'lbl' }, '구단에 요청'), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, '원하는 등번호')),
      h('div', { class: 'body', style: { display: 'flex', gap: '8px', alignItems: 'center' } }, inp, h('button', { class: 'btn', onclick: () => { close(); send('num', inp.value); } }, '요청'), h('button', { class: 'btn ghost', onclick: () => close() }, '취소'))], { clickClose: true });
  }
  return U.overlay(close => [h('div', { class: 'head' }, h('div', { class: 'lbl' }, `${r.to}에게 요청`), h('h2', { style: { margin: '2px 0 0', fontSize: '18px' } }, r.l)),
    h('div', { class: 'body', style: { display: 'grid', gap: '12px' } }, h('div', { class: 'mute' }, r.d + (r.wait ? ` · 검토 ${r.wait[0]}~${r.wait[1]}일 뒤 알림으로 답` : ' · 그 자리에서 답')),
      h('div', { style: { display: 'flex', gap: '8px' } }, h('button', { class: 'btn', onclick: () => { close(); send(k); } }, '요청 보내기'), h('button', { class: 'btn ghost', onclick: () => close() }, '취소')))], { clickClose: true });
}
// ---------- 화면 ----------
const ST = { pend: ['검토 중', ''], ok: ['수락', 'up'], no: ['거절', 'dn'], cond: ['조건부', ''], offer: ['제안 도착', 'up'] };
// v62: 이적센터와 나눠 쓰는 부분 — 재계약·이적·임대 요청, 도착한 재계약 제안, 요청 기록
const TXREQ = ['renew', 'move', 'loan'];
function reqBtns(s, keys) {
  return keys.filter(k => REQ[k] && (!REQ[k].ok || REQ[k].ok(s))).map(k => { const r = REQ[k], cd = cdLeft(s, k), pe = pendOf(s, k);
    return h('button', { class: 'opt cqbtn', disabled: cd > 0 || pe || !s.ss ? true : null, onclick: () => chooser(k) },
      h('div', { class: 't' }, h('span', { class: 'chip' }, r.to), ' ', r.l), h('div', { class: 'd' }, pe ? `검토 중 · ${C.fmtDateY(pe.due)}쯤 답` : cd > 0 ? `${cd}일 뒤 다시 요청 가능` : r.d)); });
}
function offersBox(s) {
  const offers = RQ(s).log.filter(x => x.st === 'offer'); if (!offers.length) return null;
  return h('div', { class: 'sec cqoffer' }, h('h3', null, '도착한 재계약 제안'), h('div', { class: 'in' }, ...offers.map(it => h('div', { class: 'kvrow' }, h('span', null, h('b', null, '재계약 제안 '), `${it.offer.years}년 · 주급 ${C.fmtEUR(it.offer.wage)} · ${C.fmtDateY(it.offer.exp)}까지 답`),
    h('span', { style: { display: 'flex', gap: '6px' } }, h('button', { class: 'btn sm', onclick: () => answerOffer(s, it, true) }, '서명'), h('button', { class: 'btn ghost sm', onclick: () => answerOffer(s, it, false) }, '거절'))))));
}
function reqLog(s, keep, title) {
  const L = RQ(s).log.filter(it => REQ[it.k] && keep(it.k));
  return h('div', { class: 'sec' }, h('h3', null, title || '요청 기록'), L.length ? h('div', { class: 'in cqlog' }, ...L.slice(0, 14).map(it => { const [t, cls] = ST[it.st] || ['', ''];
    return h('div', { class: 'cqlr' }, h('span', { class: 'mute' }, C.fmtDateY(it.d)), h('span', null, h('b', null, REQ[it.k].l), it.sub && SUB[it.sub] ? ` (${SUB[it.sub]})` : it.sub ? ` (${it.sub})` : '', h('br'), h('small', { class: 'mute' }, it.res || (it.due ? `${C.fmtDateY(it.due)}쯤 답` : ''), it.done ? h('span', null, ' · ', h('span', { class: 'lnk', onclick: () => U.openPlayer(it.done.pid) }, C.MD.nameOf(it.done.pid)), ' 영입') : null)), h('span', { class: 'chip ' + (cls === 'up' ? 'good' : cls === 'dn' ? 'bad' : '') }, t)); })) : h('div', { class: 'in empty' }, '아직 보낸 요청이 없습니다.'));
}
U.clubTxReq = s => ({ btns: reqBtns(s, TXREQ), offers: offersBox(s), log: reqLog(s, k => TXREQ.includes(k), '이적·재계약 요청 기록') });
U.pages.club = function () {
  const s = S(), w = s.w, v = U.st.clubv || (U.st.clubv = { tab: 'req' });
  const root = h('div', { class: 'wrap prof screen', style: { maxWidth: '1280px' } });
  const c = clubOf(s);
  if (!s.wc || !c) { root.append(U.pageHead('내 구단', ''), h('div', { class: 'sec' }, h('div', { class: 'empty' }, '소속 구단이 없습니다.'))); return root; }
  const M = mgrRel(s), lg = c.lg && w.lg[c.lg];
  let pos = null; try { const L = C.liveLeague ? C.liveLeague(s, c.lg) : null; if (L && L.t) pos = L.t.findIndex(r => r[0] === c.id) + 1; } catch (e) { }
  root.append(U.pageHead('내 구단', '구단 현황 · 감독·구단에 요청 · 선수층 · 팀 데이터'));
  root.append(h('div', { class: 'sec clubhd', style: U.themeStyle ? Object.assign({}, U.themeStyle({ c: c.c1 || '#3987e5', c2: c.c2 || '#a9c4f5' })) : null }, h('div', { class: 'in' },
    h('div', { class: 'dcht' }, U.crest ? U.crest(c, 56) : null, h('div', null, h('h2', { style: { margin: 0 } }, h('span', { class: 'lnk', onclick: () => U.openClub(c.id) }, c.name)),
      U.dotLine ? U.dotLine([lg ? h('span', { class: 'lnk', onclick: () => U.openComp({ k: 'lg', id: c.lg }) }, lg.name) : '', pos ? `${pos}위` : '', M ? h('span', null, '감독 ', h('span', { class: 'lnk', onclick: () => U.openMgr(M.n) }, M.n)) : '']) : null)),
    h('div', { class: 'dckpi' }, ...[[s.ss ? ({ key: '핵심', starter: '주전', rotation: '로테이션', backup: '백업', reserve: '후보' }[s.ss.role] || '-') : '-', '내 역할'], [`${s.car.contract + 1}. 6.`, '계약 만료'], [C.fmtEUR(s.car.wage || 0), '주급'], [`${Math.round(C.TX ? C.TX.ctOf(s) : s.car.trust)}`, '구단 신뢰 (0~100)'], [`${Math.round(s.car.trust)}`, '감독 신뢰 (0~100)'], [M ? C.WC.mgrText(M.v) : '-', '감독 평가'], [C.fmtEUR(c.cash || 0), '구단 자금']].map(([a, b]) => h('div', null, h('b', null, a), h('small', { class: 'mute' }, b)))))));
  if (v.tab === 'tx') v.tab = 'req'; // v62: 이적은 '이적센터' 탭으로 옮김
  root.append(h('div', { class: 'clubsegr' }, h('div', { class: 'seg' }, ...[['req', '요청·현황'], ['hier', '팀 내 계층'], ['data', '팀 데이터']].map(([k, l]) => h('button', { class: v.tab === k ? 'on' : '', onclick: () => { v.tab = k; U.stay(); } }, l))), h('button', { class: 'btn ghost sm', onclick: () => U.setTab('txc') }, '이적·재계약은 이적센터 ▸')));
  if (v.tab === 'data') { root.append(U.dcView ? U.dcView({ club: c.id }) : h('div', { class: 'empty' }, '데이터를 불러올 수 없습니다.')); return root; }
  if (v.tab === 'hier') { if (U.hierClubSec) root.append(U.hierClubSec(s, c.id)); return root; }
  const q = RQ(s);
  { const ob = offersBox(s); if (ob) root.append(ob); }
  // 요청 버튼 (v62: 재계약·이적·임대 요청은 이적센터로)
  const btns = reqBtns(s, Object.keys(REQ).filter(k => !TXREQ.includes(k)));
  root.append(h('div', { class: 'dcgrid' },
    h('div', { class: 'sec' }, h('h3', null, '감독·구단에 요청', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ' 감독은 그 자리에서, 구단은 며칠 검토 뒤 알림으로 답합니다')), h('div', { class: 'in cqgrid' }, ...btns),
      q.cond && q.cond.club === s.car.club ? h('div', { class: 'in', style: { fontSize: '12.5px' } }, h('span', { class: 'chip gold' }, '조건 진행 중'), ` 출전 시간 — 평점 ${q.cond.need.toFixed(1)} 이상 ${q.cond.got}/${q.cond.n}번 · ${Math.max(0, q.cond.until - today(s))}일 남음`) : null,
      q.sign ? h('div', { class: 'in mute', style: { fontSize: '12px' } }, `보강 진행 중: ${SUB[q.sign.sub]} · ${C.txWindowAt(today(s)) ? '이적시장에서 찾는 중' : '다음 이적시장 첫날부터 추진'}`) : null,
      q.grace.filter(z => today(s) - z.d <= 120).length ? h('div', { class: 'in mute', style: { fontSize: '12px' } }, '보강 요청을 거절당한 지 120일이 안 됐습니다 · 지금 불만을 드러내도 불이익이 없습니다.') : null),
    reqLog(s, k => !TXREQ.includes(k))));
  // 선수층
  const dp = depth(s);
  if (dp) root.append(h('div', { class: 'sec' }, h('h3', null, '포지션별 선수층', h('span', { class: 'mute', style: { fontSize: '12px', fontWeight: 400 } }, ` 구단 전력 ${Math.round(c.str || 0)} 기준 · 주전급 평균이 낮으면 보강 필요`)),
    h('div', { class: 'in cqdepth' }, ...['G', 'D', 'M', 'A'].map(g => { const x = dp[g];
      return h('div', { class: 'cqdg' }, h('div', { class: 'cqdh' }, h('b', null, GRPN[g]), h('span', { class: 'chip ' + (x.gap > 3 || x.thin ? 'bad' : x.gap < -1 ? 'good' : '') }, x.gap > 3 || x.thin ? '보강 필요' : x.gap < -1 ? '탄탄함' : '보통'), h('small', { class: 'mute' }, `주전급 평균 ${x.avg.toFixed(1)}`)),
        ...x.list.map(p => h('div', { class: 'cqdp' + (p.id === 'ME' ? ' me' : '') }, h('span', { class: 'tpos' }, p.pos), h('span', { class: 'lnk', onclick: () => p.id === 'ME' ? U.openMe() : p.id[0] !== '~' ? U.openPlayer(p.id) : null }, p.id === 'ME' ? `${s.p.name} (나)` : C.MD.nameOf(p.id)), h('span', { class: 'mute' }, `${p.age}세`), h('b', null, p.ovr), p.inj ? h('span', { class: 'chip bad' }, '부상') : null))); }))));
  return root;
};
})(window);
