// 터치라인 커리어 — v73 감독의 포지션 구상 (내 선수)
// 감독이 내 능력치(6대 분류)·자리별 OVR·팀 선수층·팀 지표(리그 득점·실점 순위)를 보고, 써 볼 만한 다른 자리를 제안한다.
// 예: 득점력은 아쉽지만 패스·몸싸움이 좋은 윙어 → 풀백. 어릴수록·여러 자리를 고른 선수일수록·실험을 좋아하는 감독일수록 잦다. 자주 일어나지는 않는다.
(function (G) {
'use strict';
const C = G.TC, WC = C.WC;
if (!WC || !WC.WEV) return;
const { R, clamp } = C;
const WEV = WC.WEV;
const DEF = ['CB', 'LB', 'RB', 'CDM'], ATT = ['ST', 'LW', 'RW', 'CAM'];
const hash = s => { s = String(s || ''); let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return ((h >>> 0) % 1000) / 1000; };
const jo = (w, a, b) => { const c = String(w || '').charCodeAt(String(w || '').length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b; };
const today = S => S.w.cal ? S.w.cal.d : 0;
const mgrN = S => (S.wc.rel && S.wc.rel.mgr && S.wc.rel.mgr.n) || '감독';
// 감독의 실험 성향 0~1 (이름으로 고정)
WC.mgrExp = S => hash('exp|' + mgrN(S));
// 팀 지표: 리그 득점·실점 순위 (1 = 가장 많이)
function teamRanks(S) { const c = S.w.clubs[S.car.club], LS = c && S.w.cal && S.w.cal.lg[c.lg]; if (!LS || !LS.tb) return null; const rows = Object.entries(LS.tb).map(([id, t]) => ({ id, gf: t.p ? t.gf / t.p : 0, ga: t.p ? t.ga / t.p : 0, p: t.p })); const me = rows.find(r => r.id === S.car.club); if (!me || me.p < 5) return null; const n = rows.length; return { n, gf: rows.filter(r => r.gf > me.gf).length + 1, ga: rows.filter(r => r.ga > me.ga).length + 1 }; }
WC.posPlanOf = function (S) {
  const p = S.p; if (!p || p.pos === 'GK' || !S.car.club) return null; const c = S.w.clubs[S.car.club]; if (!c || !c.sq) return null;
  const F = C.famOf(p), main = p.pos, o0 = C.ovrOf(p, main), sq = c.sq.filter(e => e[0] !== 'ME'), tr = teamRanks(S), NB = C.NEARPOS && C.NEARPOS[main] || {};
  const six = WC.six(p), lab = Object.fromEntries(six.map(x => [x[0], x[1]])), val = Object.fromEntries(six.map(x => [x[0], x[2]]));
  let best = null;
  const FP = C.formPos ? C.formPos(S.w, S.car.club) : null; /* v83: 우리 포메이션에 있는 자리만 */
  for (const q of C.POS) { if (q === 'GK' || q === main || (FP && !FP.has(q)) || (F[q] || 0) >= 65 || (NB[q] || 0) >= .9) continue; // 거의 같은 자리(예: RW→RM)는 구상 대상이 아니다
    const oq = C.ovrOf(p, q), dq = oq - o0; if (dq < (p.age <= 21 ? -12 : -9)) continue; // 어릴수록 더 과감하게
    const at = sq.filter(e => e[1] === q).map(e => e[2]).sort((a, b) => b - a), top = at[0] || 0, sec = at[1] || 0, cnt = at.filter(v => v >= oq - 3).length;
    let need = clamp((oq - sec) / 5, -1, 1) + (oq > top ? .4 : 0) + (cnt < 1 ? .5 : cnt < 2 ? .25 : 0), mx = null;
    if (tr && DEF.includes(q) && tr.ga <= Math.ceil(tr.n / 3)) { need += .35; mx = `실점이 리그 ${tr.ga}번째로 많다`; }
    if (tr && ATT.includes(q) && tr.gf >= tr.n - Math.floor(tr.n / 3)) { need += .35; mx = `득점이 리그 ${tr.n - tr.gf + 1}번째로 적다`; }
    const sc = dq / 4 + need + (NB[q] >= .8 ? .15 : 0) + (R() - .5) * .3;
    if (sc > .4 && (!best || sc > best.sc)) best = { q, sc, oq, dq, top, cnt, mx };
  }
  if (!best) return null;
  const ord = Object.keys(val).sort((a, b) => val[b] - val[a]), good = ord.slice(0, 2).map(k => lab[k]), weak = lab[ord[ord.length - 1]];
  best.why = `${weak}${jo(weak, '은', '는')} 아쉽지만 ${good.join('·')}${jo(good[good.length - 1], '이', '가')} 좋다`;
  best.need = best.mx || (best.cnt < 1 ? `팀에 ${best.q} 자원이 부족하다` : best.oq > best.top ? `지금 ${best.q} 주전보다 나을 수 있다` : `${best.q} 쪽 선수층을 두껍게 하고 싶다`);
  return best;
};
WEV.mgrPlan = { w: S => {
  const W = S.wc; if (S.car.status !== 'first' || !S.ss || S.p.pos === 'GK' || (W.mpD && today(S) - W.mpD < 150)) return 0;
  if (W.posPlan && W.posPlan.club === S.car.club && (!W.posPlan.until || W.posPlan.until > today(S))) return 0;
  const age = S.p.age, v = (S.p.versa || 1);
  let w = .1 + (age <= 21 ? .3 : age <= 24 ? .12 : 0) + .1 * (v - 1) + (['backup', 'rotation', 'reserve'].includes(S.ss.role) ? .12 : 0);
  return w * (.5 + WC.mgrExp(S)); },
  build: S => { const P = WC.posPlanOf(S); S.wc.mpD = today(S); if (!P) return null; const z = P.q, F = C.famOf(S.p), cur = F[z] || 0, n = mgrN(S), ko = (C.POSKO && C.POSKO[z]) || z;
    const lv = C.FAMLV ? C.FAMLV(cur)[0] : '';
    return { title: `${n} 감독의 구상 — ${z}`, desc: `${n} 감독이 데이터 분석관과 내 지표를 살펴본 뒤 ${ko}(${z}) 자리를 써 보고 싶다고 합니다. "${P.why}. 게다가 ${P.need}." ${z}에서의 예상 OVR ${P.oq} (지금 ${S.p.pos} ${C.ovrOf(S.p)}) · 현재 숙련 ${cur ? `${Math.round(cur)} (${lv})` : '없음'}.`, icon: 'tactic', opts: [
      { label: `${z}에서 해 본다`, desc: '8주 동안 감독 구상대로', out: [{ p: 1, chip: `${z} 실험 기용 시작`, good: 1, eff: {}, text: `당분간 ${z} 쪽으로 기용됩니다. 뛰는 만큼 ${z} 숙련도가 오르고, 안 쓰는 자리는 시즌이 끝나면 줄어듭니다.`, wc: { mgr: .06, famAdd: [z, Math.max(cur, 20)], posPlan: z, posPlanDays: 56, lean: { humble: .3 } } }] },
      { label: '몇 경기만 해 본다', desc: '3주 동안만', out: [{ p: 1, chip: `${z} 몇 경기 시험`, good: 0, eff: {}, text: null, wc: { mgr: .02, famAdd: [z, Math.max(cur, 15)], posPlan: z, posPlanDays: 21 } }] },
      { label: `${S.p.pos} 자리를 지킨다`, desc: '원래 자리에서 경쟁', out: [{ p: 1, chip: '감독이 알겠다고 했다', good: 0, eff: {}, text: null, wc: { mgr: S.ss.role === 'key' ? -.01 : -.05, posPref: S.p.pos, lean: { comp: .3 } } }] }] }; } };
})(window);
