// Road to Legend — 데이터센터 계산 (v53)
// 리그의 모든 상세 기록 경기에 경기 세부 통계 엔진(matchstats.js, 시드 고정)을 돌려 팀·선수 지표를 모은다.
// 저장하지 않는다: 경기 수가 바뀔 때만 다시 계산하고 메모리에만 둔다 (리그 한 시즌 ≈ 1초)
(function (G) {
'use strict';
const C = G.TC;
const DC = C.DC = C.DC || {};
const cache = new Map();
const SITK = { '오픈 플레이': 'open', '일반 플레이': 'open', '역습': 'counter', '코너킥': 'corner', '세트피스': 'setp', '페널티킥': 'pen' };
DC.SIT = [['open', '오픈 플레이'], ['counter', '역습'], ['corner', '코너킥'], ['setp', '프리킥 크로스 등'], ['fk', '직접 프리킥'], ['pen', '페널티킥']];
DC.BINS = ["1–15'", "16–30'", "31–45'", "46–60'", "61–75'", "76–90'+"];
const binOf = m => Math.min(5, Math.floor(Math.max(0, m - 1) / 15));
const TK = ['crsG', 'crsGo', 'fkG', 'crsSh', 'pass', 'passA', 'touch', 'boxT', 'lng', 'lngA', 'crs', 'crsA', 'tkl', 'int', 'clr', 'gdW', 'adW', 'drb', 'foul', 'offs', 'km', 'spr', 'sprN', 'passOpp', 'passOwn', 'pos', 'corn', 'sh', 'sot', 'shIn', 'shOut', 'bigC', 'bigMiss', 'xg', 'xgOpen', 'xgSet', 'npxg', 'xgot', 'blk', 'sav', 'y', 'r', 'goals'];
const PK = ['crsKp', 'crsAs', 'kp', 'xa', 'pass', 'passA', 'touch', 'lng', 'lngA', 'crs', 'crsA', 'fin3', 'lineBr', 'tkl', 'int', 'clr', 'rec', 'gdW', 'gdL', 'adW', 'adL', 'drb', 'drbF', 'fouled', 'foul', 'past', 'boxT', 'km', 'spr', 'sprN', 'g', 'a', 'sh', 'sot', 'bigC', 'xg', 'npxg', 'sav', 'faced', 'conc', 'y', 'r', 'disp'];
function newTeam(id) { const T = { id, m: 0, w: 0, d: 0, l: 0, pts: 0, gf: 0, ga: 0, cs: 0, og: 0, ogA: 0, A: {}, gSit: {}, gaSit: {}, gHead: 0, gOut: 0, gaHead: 0, bins: [0, 0, 0, 0, 0, 0], binsA: [0, 0, 0, 0, 0, 0], shots: [], shotsA: [], gdL: 0, adL: 0, form: [] }; for (const k of TK) { T[k] = 0; T.A[k] = 0; } return T; }
function newPl(id, club) { const P = { id, club, pos: '', role: '', apps: 0, st: 0, min: 0, rt: 0, rtN: 0, top: 0 }; for (const k of PK) P[k] = 0; return P; }
// 범위(scope): 'L:리그' · 'CUP:키' · 'CONT:키' · 'INTL:키' (v54: 국내 컵·대륙 대회·국가대항전도). 리그 ID만 주면 리그
const scopeOf = id => { const t = String(id || ''); const m = t.match(/^(L|CUP|CONT|INTL):(.*)$/); return m ? { k: m[1], key: m[2] } : { k: 'L', key: t }; };
DC.scopeOf = scopeOf;
const grpName = (grp, k) => grp === 'CUP' ? (() => { const [n2, kd] = String(k).split(':'); return kd === 'lcup' ? ((C.LCUPNAME || {})[n2] || `${C.natName(n2)} 리그컵`) : ((C.CUPNAME || {})[n2] || `${C.natName(n2)} 컵`); })() : ((C.COMPS && C.COMPS[k] && C.COMPS[k].name) || (C.TDEF && C.TDEF[k] && C.TDEF[k].name) || k);
DC.grpName = grpName;
// 진행 중 시즌의 상세 기록 경기들 → [{a, b, ga, gb, d, dd(), title, key, nat, ctx}]
function liveRows(S, scope) {
  const sc = scopeOf(scope), w = S.w;
  const st = G.TCUI && G.TCUI.liveSt ? G.TCUI.liveSt() : null; if (!st) return null;
  if (sc.k === 'L') {
    const x = C.liveLeagueRows && C.liveLeagueRows(S, sc.key); if (!x) return null;
    const lgN = (w.lg[sc.key] || {}).name || '리그', sl = (w.cal && w.cal.lg[sc.key] || {}).label || '';
    const rows = C.MD.leagueRows(w, x.L).filter(r => r.det).sort((a, b) => (a.d || 0) - (b.d || 0) || a.i - b.i)
      .map(r => ({ a: r.a, b: r.b, ga: r.ga, gb: r.gb, d: r.d, i: r.i, dd: () => C.MD.leagueMatch(st, x.L, r.i), key: sc.key + '|live|' + r.i, title: `${lgN} ${sl} · ${C.rdOf(w, sc.key, r.r)}${r.d != null ? ' · ' + C.fmtDateY(r.d) : ''}`, ctx: { st, lg: sc.key, L: x.L, i: r.i, date: r.d } }));
    return { rows, st, nat: false, name: lgN };
  }
  const list = (st[sc.k] || {})[sc.key]; if (!list) return null;
  const nat = sc.k === 'INTL', nm = grpName(sc.k, sc.key), id = x => nat ? x : C.cidOf(w, x);
  const rows = list.filter(r => r[6]).map((r, j) => ({ a: id(r[1]), b: id(r[2]), ga: r[3], gb: r[4], pw: r[7] != null ? id(r[7]) : null, d: r[8], i: j, nat, dd: () => C.MD.decode(st, r), key: sc.k + '|' + sc.key + '|' + r[8] + '|' + r[1] + '|' + r[2], title: `${nm} · ${r[0]}${r[8] != null ? ' · ' + C.fmtDateY(r[8]) : ''}`, ctx: { st, grp: sc.k, key: sc.key, stage: r[0], date: r[8] } }))
    .sort((a, b) => (a.d || 0) - (b.d || 0));
  return { rows, st, nat, name: nm };
}
DC.teamsOf = (S, scope) => { const x = liveRows(S, scope); if (!x) return []; const n = new Map(); for (const r of x.rows) for (const t of [r.a, r.b]) n.set(t, (n.get(t) || 0) + 1); return [...n.keys()].sort((a, b) => n.get(b) - n.get(a)); }; // 경기 수 많은 팀부터
DC.count = (S, scope) => { const x = liveRows(S, scope); return x ? x.rows.length : 0; };
// 데이터센터에서 고를 수 있는 범위: 진행 중 리그 + 상세 기록이 있는 컵·대륙 대회·국가대항전
DC.scopes = function (S) {
  const w = S.w, out = []; if (!w.cal) return out;
  for (const id in w.cal.lg || {}) if (w.lg[id]) out.push({ id: 'L:' + id, k: 'L', name: w.lg[id].name, tier: w.lg[id].tier || 1, nat: false, lg: id });
  const st = G.TCUI && G.TCUI.liveSt ? G.TCUI.liveSt() : null;
  if (st) for (const grp of ['CONT', 'CUP', 'INTL']) for (const k in st[grp] || {}) { const n = (st[grp][k] || []).filter(r => r[6]).length; if (n) out.push({ id: grp + ':' + k, k: grp, name: grpName(grp, k), n, nat: grp === 'INTL' }); }
  return out;
};
DC.league = async function (S, lgId, onProg) {
  const w = S.w, X = liveRows(S, lgId); if (!X) return null;
  const key = lgId + '|' + w.year + '|' + X.rows.length;
  if (cache.has(key)) return cache.get(key);
  const U = G.TCUI, out = { lg: lgId, n: 0, teams: {}, players: {}, key, nat: X.nat, name: X.name, mt: [] };
  const team = id => out.teams[id] || (out.teams[id] = newTeam(id));
  const t0 = Date.now();
  for (let i = 0; i < X.rows.length; i++) {
    const r = X.rows[i];
    let ms = null, dd = null;
    try { dd = r.dd(); ms = U.matchMs({ a: r.a, b: r.b, ga: r.ga, gb: r.gb, d: dd, key: r.key, nat: r.nat, ctx: { date: r.d } }); } catch (e) { ms = null; }
    if (!ms || !ms.H) continue;
    out.n++; const mi = out.mt.length; out.mt.push({ title: r.title, a: r.a, b: r.b, ga: r.ga, gb: r.gb, pw: r.pw || null, d: dd, nat: !!r.nat, key: r.key, ctx: r.ctx, dt: r.d });
    const ids = [r.a, r.b], G2 = [r.ga, r.gb];
    for (let s = 0; s < 2; s++) {
      const T = team(ids[s]), me = C.MS.team(ms, s), op = C.MS.team(ms, 1 - s);
      T.m++; T.gf += G2[s]; T.ga += G2[1 - s]; if (!G2[1 - s]) T.cs++;
      const res = G2[s] > G2[1 - s] ? 'W' : G2[s] < G2[1 - s] ? 'L' : 'D'; T[res.toLowerCase()]++; T.pts += res === 'W' ? 3 : res === 'D' ? 1 : 0; T.form.push(res);
      for (const k of TK) { T[k] += me[k] || 0; T.A[k] += op[k] || 0; }
      for (const p of ms.PL[s]) { T.gdL += (p.st && p.st.gdL) || 0; T.adL += (p.st && p.st.adL) || 0; }
      for (const z of ms.shots) {
        if (z.res !== '골') continue;
        const sk = z.fk ? 'fk' : SITK[z.sit] || 'open', bi = binOf(z.m);
        if (z.s === s) { T.gSit[sk] = (T.gSit[sk] || 0) + 1; if (z.type === '헤더') T.gHead++; if (!z.inBox) T.gOut++; T.bins[bi]++; }
        else { T.gaSit[sk] = (T.gaSit[sk] || 0) + 1; if (z.type === '헤더') T.gaHead++; T.binsA[bi]++; }
      }
      for (const z of ms.shots) if (z.s === 1 - s) T.shotsA.push(Object.assign({}, z, { s: 0, mi, opp: ids[1 - s], gf: G2[s], gag: G2[1 - s] }));
      for (const z of ms.shots) if (z.s === s) T.shots.push(Object.assign({}, z, { s: 0, mi, opp: ids[1 - s], gf: G2[s], gag: G2[1 - s] }));
    }
    // 자책골 (슈팅 기록에 없는 골)
    for (const e of (dd && dd.ev) || []) if (e.k === 'o') { team(ids[e.s]).og++; team(ids[1 - e.s]).ogA++; }
    // 선수
    for (let s = 0; s < 2; s++) for (const p of ms.PL[s]) {
      if (!p.min) continue;
      const P = out.players[p.id] || (out.players[p.id] = newPl(p.id, ids[s]));
      P.club = ids[s]; P.pos = p.pos || P.pos; P.role = p.role || P.role; P.apps++; if (p.start) P.st++; P.min += p.min;
      if (p.rt) { P.rt += p.rt; P.rtN++; }
      const q = p.st || {}; for (const k of PK) P[k] += q[k] || 0; if ((q.top || 0) > P.top) P.top = q.top;
    }
    if (onProg && i % 12 === 11) { onProg((i + 1) / X.rows.length); await new Promise(f => setTimeout(f, 0)); }
  }
  out.ms = Date.now() - t0;
  // 리그 평균
  const L = Object.values(out.teams);
  out.avg = {}; for (const m of DC.TM) { const v = L.map(T => m.f(T)).filter(x => x != null && isFinite(x)); out.avg[m.k] = v.length ? v.reduce((a, b) => a + b, 0) / v.length : 0; }
  cache.set(key, out); if (cache.size > 6) cache.delete(cache.keys().next().value);
  return out;
};
const per = (T, k) => T.m ? T[k] / T.m : 0;
const pct = (a, b) => b ? a / b * 100 : 0;
const share = (T, ks) => { const g = ks.reduce((a, k) => a + (T.gSit[k] || 0), 0); return T.gf ? g / T.gf * 100 : 0; };
// ---------- 팀 지표 목록 ----------
// f(T): 값 · b: 1 = 클수록 좋음, -1 = 작을수록 좋음 · c: 묶음 · u: 단위 · d: 소수 자리 · s: 설명(코멘트에 쓰는 말)
DC.TM = [
  { k: 'gf', l: '경기당 득점', c: 'att', b: 1, d: 2, f: T => T.m ? T.gf / T.m : 0, s: '득점' },
  { k: 'xg', l: '경기당 xG', c: 'att', b: 1, d: 2, f: T => per(T, 'xg'), s: '기대 득점(xG)' },
  { k: 'sh', l: '경기당 슈팅', c: 'att', b: 1, d: 1, f: T => per(T, 'sh'), s: '슈팅 수' },
  { k: 'sotp', l: '유효 슈팅 비율', c: 'att', b: 1, d: 1, u: '%', f: T => pct(T.sot, T.sh), s: '유효 슈팅 비율' },
  { k: 'conv', l: '슈팅 전환율', c: 'att', b: 1, d: 1, u: '%', f: T => pct(T.gf, T.sh), s: '슈팅 대비 득점' },
  { k: 'fin', l: '마무리 (득점−xG)', c: 'att', b: 1, d: 1, abs: 1, f: T => T.gf - T.xg, s: '기대 득점(xG) 대비 득점' },
  { k: 'bigC', l: '경기당 결정적 기회', c: 'att', b: 1, d: 2, f: T => per(T, 'bigC'), s: '결정적 기회 창출' },
  { k: 'boxT', l: '경기당 박스 안 터치', c: 'att', b: 1, d: 1, f: T => per(T, 'boxT'), s: '박스 안 터치' },
  { k: 'shOut', l: '박스 밖 슈팅 비중', c: 'att', b: 0, d: 1, u: '%', f: T => pct(T.shOut, T.sh), s: '중거리 슈팅 비중' },
  { k: 'gCounter', l: '역습 득점 비중', c: 'att', b: 0, d: 1, u: '%', f: T => share(T, ['counter']), s: '역습을 통한 득점 비중' },
  { k: 'gSet', l: '세트피스 득점 비중', c: 'att', b: 0, d: 1, u: '%', f: T => share(T, ['corner', 'setp', 'fk']), s: '세트피스(코너·프리킥) 득점 비중' },
  { k: 'gCrs', l: '크로스 득점 비중', c: 'att', b: 0, d: 1, u: '%', f: T => pct(T.crsG, T.gf), s: '크로스로 만든 골 비중 (코너킥·프리킥 크로스 포함)' },
  { k: 'gCrsO', l: '오픈 플레이 크로스 득점', c: 'att', b: 1, d: 0, f: T => T.crsGo, s: '코너·프리킥을 뺀 크로스 득점 수', tot: 1 },
  { k: 'gFk', l: '직접 프리킥 득점', c: 'att', b: 1, d: 0, f: T => T.fkG, s: '직접 프리킥 골 수', tot: 1 },
  { k: 'crsConv', l: '크로스 슈팅 득점률', c: 'att', b: 1, d: 1, u: '%', f: T => pct(T.crsG, T.crsSh), s: '크로스에서 나온 슈팅 중 골이 된 비율' },
  { k: 'gHead', l: '헤더 득점 비중', c: 'att', b: 0, d: 1, u: '%', f: T => pct(T.gHead, T.gf), s: '헤더(크로스·세트피스 머리) 득점 비중' },
  { k: 'ga', l: '경기당 실점', c: 'def', b: -1, d: 2, f: T => T.m ? T.ga / T.m : 0, s: '실점' },
  { k: 'xga', l: '경기당 허용 xG', c: 'def', b: -1, d: 2, f: T => T.m ? T.A.xg / T.m : 0, s: '상대에게 허용한 xG' },
  { k: 'shA', l: '경기당 허용 슈팅', c: 'def', b: -1, d: 1, f: T => T.m ? T.A.sh / T.m : 0, s: '허용 슈팅' },
  { k: 'csp', l: '무실점 경기 비율', c: 'def', b: 1, d: 0, u: '%', f: T => pct(T.cs, T.m), s: '무실점 경기' },
  { k: 'tkl', l: '경기당 태클', c: 'def', b: 1, d: 1, f: T => per(T, 'tkl'), s: '태클 수' },
  { k: 'int', l: '경기당 가로채기', c: 'def', b: 1, d: 1, f: T => per(T, 'int'), s: '가로채기' },
  { k: 'clr', l: '경기당 걷어내기', c: 'def', b: 0, d: 1, f: T => per(T, 'clr'), s: '걷어내기' },
  { k: 'gdp', l: '그라운드 경합 성공률', c: 'def', b: 1, d: 1, u: '%', f: T => pct(T.gdW, T.gdW + T.gdL), s: '태클·지상 경합 성공률' },
  { k: 'adp', l: '공중볼 경합 성공률', c: 'def', b: 1, d: 1, u: '%', f: T => pct(T.adW, T.adW + T.adL), s: '공중볼 경합 성공률' },
  { k: 'ppda', l: '압박 강도 (PPDA)', c: 'def', b: -1, d: 1, f: T => { const a = T.tkl + T.int + T.foul; return a ? T.A.passOwn / a : 0; }, s: '압박 강도(PPDA, 낮을수록 강함)' },
  { k: 'foul', l: '경기당 파울', c: 'def', b: -1, d: 1, f: T => per(T, 'foul'), s: '파울' },
  { k: 'gaSet', l: '세트피스 실점 비중', c: 'def', b: -1, d: 1, u: '%', f: T => { const g = (T.gaSit.corner || 0) + (T.gaSit.setp || 0); return T.ga ? g / T.ga * 100 : 0; }, s: '세트피스 실점 비중' },
  { k: 'pos', l: '평균 점유율', c: 'pass', b: 0, d: 1, u: '%', f: T => per(T, 'pos'), s: '점유율' },
  { k: 'pass', l: '경기당 패스', c: 'pass', b: 0, d: 0, f: T => per(T, 'pass'), s: '패스 시도' },
  { k: 'passp', l: '패스 성공률', c: 'pass', b: 1, d: 1, u: '%', f: T => pct(T.passA, T.pass), s: '패스 성공률' },
  { k: 'oppP', l: '상대 진영 패스 비중', c: 'pass', b: 1, d: 1, u: '%', f: T => pct(T.passOpp, T.passOpp + T.passOwn), s: '상대 진영 패스 비중' },
  { k: 'lngp', l: '롱패스 성공률', c: 'pass', b: 1, d: 1, u: '%', f: T => pct(T.lngA, T.lng), s: '롱패스 성공률' },
  { k: 'crs', l: '경기당 크로스', c: 'pass', b: 0, d: 1, f: T => per(T, 'crs'), s: '크로스 시도' },
  { k: 'crsp', l: '크로스 성공률', c: 'pass', b: 1, d: 1, u: '%', f: T => pct(T.crsA, T.crs), s: '크로스 정확도' },
  { k: 'drb', l: '경기당 드리블 성공', c: 'pass', b: 1, d: 1, f: T => per(T, 'drb'), s: '드리블 돌파' },
  { k: 'corn', l: '경기당 코너킥', c: 'pass', b: 1, d: 1, f: T => per(T, 'corn'), s: '코너킥 획득' },
  { k: 'km', l: '경기당 활동량', c: 'phys', b: 1, d: 1, u: 'km', f: T => per(T, 'km'), s: '팀 활동량' },
  { k: 'spr', l: '경기당 스프린트 거리', c: 'phys', b: 1, d: 2, u: 'km', f: T => per(T, 'spr'), s: '스프린트 거리' },
  { k: 'sprN', l: '경기당 스프린트 횟수', c: 'phys', b: 1, d: 0, f: T => per(T, 'sprN'), s: '스프린트 횟수' }
];
DC.TMK = Object.fromEntries(DC.TM.map(m => [m.k, m]));
// ---------- 선수 지표 (90분당 또는 비율) ----------
const p90 = (P, k) => P.min ? P[k] / P.min * 90 : 0;
DC.PM = [
  { k: 'rt', l: '평균 평점', b: 1, d: 2, f: P => P.rtN ? P.rt / P.rtN : 0 },
  { k: 'g', l: '득점', b: 1, d: 0, f: P => P.g, tot: 1 }, { k: 'a', l: '도움', b: 1, d: 0, f: P => P.a, tot: 1 },
  { k: 'g90', l: '90분당 득점', b: 1, d: 2, f: P => p90(P, 'g') }, { k: 'xg90', l: '90분당 xG', b: 1, d: 2, f: P => p90(P, 'xg') },
  { k: 'xa90', l: '90분당 xA', b: 1, d: 2, f: P => p90(P, 'xa') }, { k: 'kp90', l: '90분당 키패스', b: 1, d: 2, f: P => p90(P, 'kp') },
  { k: 'sh90', l: '90분당 슈팅', b: 1, d: 2, f: P => p90(P, 'sh') }, { k: 'drb90', l: '90분당 드리블 성공', b: 1, d: 2, f: P => p90(P, 'drb') },
  { k: 'passp', l: '패스 성공률', b: 1, d: 1, u: '%', f: P => pct(P.passA, P.pass) }, { k: 'pass90', l: '90분당 패스', b: 1, d: 1, f: P => p90(P, 'pass') },
  { k: 'crs90', l: '90분당 크로스', b: 1, d: 2, f: P => p90(P, 'crs') }, { k: 'crsAs', l: '크로스 도움', b: 1, d: 0, f: P => P.crsAs || 0, tot: 1 }, { k: 'crsKp90', l: '90분당 크로스 키패스', b: 1, d: 2, f: P => p90(P, 'crsKp') }, { k: 'lb90', l: '90분당 라인 브레이킹 패스', b: 1, d: 2, f: P => p90(P, 'lineBr') },
  { k: 'tkl90', l: '90분당 태클', b: 1, d: 2, f: P => p90(P, 'tkl') }, { k: 'int90', l: '90분당 가로채기', b: 1, d: 2, f: P => p90(P, 'int') },
  { k: 'rec90', l: '90분당 볼 회수', b: 1, d: 2, f: P => p90(P, 'rec') }, { k: 'clr90', l: '90분당 걷어내기', b: 1, d: 2, f: P => p90(P, 'clr') },
  { k: 'gdp', l: '그라운드 경합 성공률', b: 1, d: 1, u: '%', f: P => pct(P.gdW, P.gdW + P.gdL) }, { k: 'adp', l: '공중볼 경합 성공률', b: 1, d: 1, u: '%', f: P => pct(P.adW, P.adW + P.adL) },
  { k: 'km90', l: '90분당 활동량', b: 1, d: 2, u: 'km', f: P => p90(P, 'km') }, { k: 'spr90', l: '90분당 스프린트 횟수', b: 1, d: 1, f: P => p90(P, 'sprN') },
  { k: 'top', l: '최고 속도', b: 1, d: 1, u: 'km/h', f: P => P.top }, { k: 'min', l: '출전 시간', b: 1, d: 0, u: "'", f: P => P.min, tot: 1 },
  { k: 'sv', l: '선방률', b: 1, d: 1, u: '%', gk: 1, f: P => pct(P.sav, P.faced) }
];
DC.PMK = Object.fromEntries(DC.PM.map(m => [m.k, m]));
// 리그 안 순위 (1 = 가장 좋음)와 백분위 (100 = 가장 좋음)
DC.rank = (D, k, id) => {
  const m = DC.TMK[k]; const L = Object.values(D.teams).map(T => [T.id, m.f(T)]);
  L.sort((a, b) => m.b < 0 ? a[1] - b[1] : b[1] - a[1]);
  const i = L.findIndex(x => x[0] === id); return { r: i + 1, n: L.length, pct: L.length > 1 ? (1 - i / (L.length - 1)) * 100 : 50 };
};
// ---------- 코멘트: 리그에서 두드러지는 점 ----------
DC.comments = (D, id, name) => {
  const T = D.teams[id]; if (!T || T.m < 3) return [];
  const out = [];
  for (const m of DC.TM) {
    const v = m.f(T), a = D.avg[m.k]; if (!isFinite(v) || !a) continue;
    const rk = DC.rank(D, m.k, id), n = rk.n;
    if (m.abs) { // 차이 지표: 백분율 대신 값 그대로
      if (rk.r <= 2 && v > 1) out.push({ w: 40 + v * 3, tone: 1, sect: '공격', t: `${m.s}: 리그 ${rk.r}위 · 기대보다 ${v.toFixed(1)}골 더 넣음 (마무리가 좋음).` });
      else if (rk.r >= n - 1 && v < -1) out.push({ w: 38 - v * 3, tone: -1, sect: '공격', t: `${m.s}: 리그 ${rk.r}위 · 기대보다 ${(-v).toFixed(1)}골 덜 넣음 (기회를 놓침).` });
      continue;
    }
    const diff = (v - a) / Math.abs(a) * 100;
    const sect = m.c === 'att' ? '공격' : m.c === 'def' ? '수비' : m.c === 'pass' ? '빌드업' : '체력';
    const val = `${v.toFixed(m.d)}${m.u || ''}`;
    if (m.b === 0) { // 성향 지표: 좋고 나쁨이 아니라 스타일
      if (Math.abs(diff) >= 25 && (rk.r <= 3 || rk.r >= n - 2)) out.push({ w: Math.abs(diff) / 2, tone: 0, sect, t: `${m.s} ${val} · 리그 평균보다 ${Math.abs(diff).toFixed(0)}% ${diff > 0 ? '높음' : '낮음'} (리그 ${rk.r}위).` });
      continue;
    }
    const good = m.b > 0 ? diff > 0 : diff < 0;
    if (rk.r <= 2 && Math.abs(diff) >= 8) out.push({ w: Math.abs(diff) + 30, tone: 1, sect, t: `${m.s}: 리그 ${rk.r}위 (${val}) · 평균보다 ${Math.abs(diff).toFixed(0)}% ${m.b > 0 ? '높음' : '낮음'}.` });
    else if (rk.r >= n - 1 && Math.abs(diff) >= 8) out.push({ w: Math.abs(diff) + 25, tone: -1, sect, t: `${m.s}: 리그 ${rk.r}위 (최하위권, ${val}) · 평균보다 ${Math.abs(diff).toFixed(0)}% ${m.b > 0 ? '낮음' : '높음'}.` });
    else if (Math.abs(diff) >= 22) out.push({ w: Math.abs(diff), tone: good ? 1 : -1, sect, t: `${m.s}: 리그 ${rk.r}위 (${val}) · 평균보다 ${Math.abs(diff).toFixed(0)}% ${diff > 0 ? '높음' : '낮음'}.` });
  }
  out.sort((a, b) => b.w - a.w);
  return out.slice(0, 10);
};
DC.clear = () => cache.clear();
})(typeof window !== 'undefined' ? window : globalThis);
