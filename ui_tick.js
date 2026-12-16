// Road to Legend — v79.4 티커 해설: 경기 기록(슈팅·코너킥·반칙·점유율·교체)으로 만든 흐름 해설과 경기 전 소개
// 경기 상세의 '티커' 탭과 실시간 중계 팝업이 같이 쓴다. 같은 경기는 언제 열어도 같은 문장 (경기 키로 시드 고정)
(function (G) {
'use strict';
const U = G.TCUI = G.TCUI || {}, C = G.TC;
const josa = (w, a, b) => C.jo ? C.jo(w, a, b) : w + a;
const pickR = (r, arr) => arr[Math.floor(r() * arr.length) % arr.length];

// 덜 위험한 슈팅 한 줄 (빗나감·막힘·선방)
U.tkShot2 = function (z, nm, tn, K) {
  const r = C.seeded('t2|' + K + z.m + '|' + z.p), p = nm(z.p), far = z.dx >= 18, hd = z.type === '헤더';
  const what = hd ? '헤더' : far ? '중거리 슈팅' : '슈팅';
  if (z.res === '막힘') return pickR(r, [`${p}의 ${what}, 수비 몸에 맞고 굴절된다.`, `${p}이(가) 때려 보지만 수비가 몸으로 막아선다.`, `${p}의 ${josa(what, '이', '가')} 수비벽에 걸린다.`]);
  if (z.res === '선방') return pickR(r, [`${p}의 ${what}, 골키퍼가 안정적으로 잡아낸다.`, `${p}의 ${josa(what, '이', '가')} 골문으로 향했지만 골키퍼 정면.`, `${p}이(가) 골문을 노렸지만 골키퍼가 쳐낸다.`]);
  return pickR(r, [`${p}의 ${josa(what, '이', '가')} ${far ? '크로스바 위로 넘어간다' : '골대 옆으로 벗어난다'}.`, `${p}, ${hd ? '헤더가 빗나간다' : '슈팅이 골문을 외면한다'}.`, `${p}의 ${what}. 방향이 아쉽다.`, `${tn(z.s)}의 공격 마무리, ${p}의 ${what}은 빗나간다.`]);
};

// 리그 순위·최근 5경기 (이 경기 전 기준)
function standing(S, lid, id, mdate) {
  const w = S.w; if (!C.liveLeagueRows || !C.MD) return null; const x = C.liveLeagueRows(S, lid); if (!x) return null;
  const T = {}; const row = k => T[k] || (T[k] = { id: k, p: 0, pts: 0, gf: 0, ga: 0 });
  for (const r of C.MD.leagueRows(w, x.L)) { if (r.d == null || (mdate != null && r.d >= mdate)) continue; const A = row(r.a), B = row(r.b); A.p++; B.p++; A.gf += r.ga; A.ga += r.gb; B.gf += r.gb; B.ga += r.ga; if (r.ga > r.gb) A.pts += 3; else if (r.ga < r.gb) B.pts += 3; else { A.pts++; B.pts++; } }
  for (const c of (w.lg[lid] || { clubs: [] }).clubs) row(c);
  const rows = Object.values(T).sort((a, b) => b.pts - a.pts || (b.gf - b.ga) - (a.gf - a.ga) || b.gf - a.gf);
  const i = rows.findIndex(r => r.id === id); if (i < 0) return null;
  return { pos: i + 1, n: rows.length, pts: rows[i].pts, p: rows[i].p };
}
function formOf(S, id, mdate) {
  const w = S.w, c = w.clubs[id]; if (!c || !c.lg || !C.liveLeagueRows || !C.MD) return [];
  const x = C.liveLeagueRows(S, c.lg); if (!x) return [];
  const rows = C.MD.leagueRows(w, x.L).filter(r => (r.a === id || r.b === id) && r.d != null && (mdate == null || r.d < mdate)).sort((a, b) => a.d - b.d).slice(-5);
  return rows.map(r => { const f = r.a === id ? r.ga : r.gb, g = r.a === id ? r.gb : r.ga; return f > g ? '승' : f < g ? '패' : '무'; });
}
// 주의할 선수: 선발 중 이번 시즌 리그 골이 가장 많은 선수 (이 경기 골은 빼고), 없으면 능력치가 가장 높은 선수
// v79.5: 주의할 선수 — 선발 중 이번 시즌 리그 평균 평점이 가장 높은 선수 (이 경기 전까지, 3경기 이상). 기록이 없으면 능력치
function seasonOf(S, club, mdate) {
  const w = S.w, c = club && w.clubs[club], x0 = c && c.lg && C.liveLeagueRows ? C.liveLeagueRows(S, c.lg) : null, P = {};
  if (!x0) return P;
  const pp = id => P[id] || (P[id] = { n: 0, g: 0, a: 0, rs: 0 });
  for (const r of C.MD.leagueRows(w, x0.L)) { if ((r.a !== club && r.b !== club) || r.d == null || (mdate != null && r.d >= mdate)) continue; const sd = r.a === club ? 0 : 1, dd = C.MD.leagueMatch({ P: C.calDict(w).P }, x0.L, r.i); if (!dd || !dd.ln) continue;
    for (const x of dd.ln[sd] || []) { const q = pp(x.id); q.n++; q.rs += x.rt || 0; }
    for (const e of dd.ev || []) if (e.s === sd && 'gp'.includes(e.k)) { if (e.p) pp(e.p).g++; if (e.a) pp(e.a).a++; } }
  return P;
}
function keyMan(S, d, sd, nm, club, mdate) {
  const ln = (d.ln && d.ln[sd] || []).filter(x => x.start && x.id && x.id !== 'ME'); if (!ln.length) return null;
  const F = G.FC27, P = club ? seasonOf(S, club, mdate) : {};
  let best = null;
  for (const x of ln) { const q = P[x.id], avg = q && q.n >= 3 ? q.rs / q.n : 0, ovr = /^\d+$/.test(String(x.id)) && F && F.P[+x.id] ? F.P[+x.id][11] : 0;
    const sc = avg ? 100 + avg * 10 : ovr / 10; if (!best || sc > best.sc) best = { id: x.id, q, avg, ovr, sc, pos: x.sp || (U.posLookup ? U.posLookup(S)(x.id) : '') }; }
  if (!best) return null;
  const pp = best.pos ? ` (${best.pos})` : ''; // v79.8: 포지션
  if (best.avg) return `주의할 선수: ${nm(best.id)}${pp} — 올 시즌 리그 ${best.q.n}경기 ${best.q.g}골 ${best.q.a}도움 · 평점 ${best.avg.toFixed(2)}`;
  return best.ovr ? `주의할 선수: ${nm(best.id)}${pp} — 팀 내 최고 능력치 (OVR ${best.ovr})` : `주의할 선수: ${nm(best.id)}${pp}`;
}

// v79.5: 경기 종료 요약 — 지표 비교 + 그날 경기를 한 줄로
function summary(X, r) {
  const { o, d, M, tn, nm } = X; if (!M) return null;
  const T = [C.MS.team(M, 0, 2), C.MS.team(M, 1, 2)], ga = o.ga, gb = o.gb, f1 = v => (Math.round((v || 0) * 100) / 100).toFixed(2);
  const W = ga > gb ? 0 : gb > ga ? 1 : -1, Lz = W < 0 ? -1 : 1 - W, xg = [T[0].xg || 0, T[1].xg || 0], sh = [T[0].sh || 0, T[1].sh || 0], pos = [T[0].pos || 50, 100 - (T[0].pos || 50)];
  const big = [T[0].bigC || 0, T[1].bigC || 0], sot = [T[0].sot || 0, T[1].sot || 0];
  const rows = [`슈팅 ${sh[0]}–${sh[1]} · 유효 ${sot[0]}–${sot[1]} · xG ${f1(xg[0])}–${f1(xg[1])} · 점유율 ${pos[0]}%–${pos[1]}%`];
  const goals = (d.ev || []).filter(e => 'gpo'.includes(e.k)).sort((a, b) => (a.et ? 200 : 0) + a.m - ((b.et ? 200 : 0) + b.m));
  // 역전 여부·결승골 시각
  let sa = 0, sb = 0, trailed = [false, false], decider = null;
  for (const e of goals) { if (e.s === 0) sa++; else sb++; if (sa < sb) trailed[0] = true; if (sb < sa) trailed[1] = true; if (W >= 0 && decider == null && (W === 0 ? sa : sb) === (W === 0 ? gb : ga) + 1 && e.s === W) decider = e; }
  const L = [];
  // v79.9: 승점은 리그·리그 페이즈·조별리그에만 — 토너먼트 무승부는 연장·승부차기 결과로 말한다
  const cx = o.ctx || {}, pts = !!(cx.lg || cx.L) || /리그 페이즈|조별|그룹|Group|League phase/i.test(String(cx.stage || '') + ' ' + String(o.title || ''));
  if (W < 0 && o.pw != null) { const pw = o.pw === o.a ? 0 : 1; L.push(`${o.et || d.et ? '연장까지 ' : ''}${ga}-${gb}로 승부를 가리지 못했고, 승부차기 끝에 ${josa(tn(pw), '이', '가')} 다음 단계로 올라갔다.`);
    const hi = xg[0] - xg[1] >= .6 ? 0 : xg[1] - xg[0] >= .6 ? 1 : -1; if (hi >= 0 && hi !== pw) L.push(`${josa(tn(hi), '은', '는')} 기대 득점 ${f1(xg[hi])}로 더 많은 기회를 만들고도 탈락했다.`); }
  else if (W < 0) {
    const hi = xg[0] - xg[1] >= .6 ? 0 : xg[1] - xg[0] >= .6 ? 1 : -1;
    if (hi >= 0) L.push(`${josa(tn(hi), '이', '가')} 기대 득점 ${f1(xg[hi])}로 더 많은 기회를 만들었지만 마무리가 부족해 ${pts ? '승점 1에 그쳤다' : '비기는 데 그쳤다'}.`);
    else if (ga + gb === 0) L.push(pickR(r, ['양 팀 모두 결정적인 장면을 많이 만들지 못한 채 득점 없이 비겼다.', '단단한 수비 싸움 끝에 0-0.']));
    else L.push(pickR(r, ['지표도 결과도 팽팽했다. 공평한 무승부.', `주고받는 흐름 속에 ${ga}-${gb} 무승부로 끝났다.`]));
  } else {
    const wx = xg[W], lx = xg[Lz], gd = Math.abs(ga - gb);
    if (lx - wx >= .5) L.push(`${josa(tn(Lz), '이', '가')} xG ${f1(lx)}로 앞섰지만, ${josa(tn(W), '이', '가')} 적은 기회를 효율적으로 살려 이겼다.`);
    else if (pos[W] <= 42 && sh[W] < sh[Lz]) L.push(`점유율은 ${tn(Lz)} ${pos[Lz]}%. ${josa(tn(W), '은', '는')} 공을 내주고 역습으로 승리를 가져갔다.`);
    else if (gd >= 3 || (wx - lx >= 1.5 && sh[W] >= sh[Lz] * 1.6)) L.push(`${josa(tn(W), '이', '가')} 슈팅 ${sh[W]}개, xG ${f1(wx)}로 경기를 지배하며 완승을 거뒀다.`);
    else L.push(pickR(r, [`${josa(tn(W), '이', '가')} 근소하게 앞선 흐름을 끝까지 지켜 ${ga}-${gb}로 이겼다.`, `팽팽한 승부에서 ${josa(tn(W), '이', '가')} 한 끗 차이로 웃었다.`]));
    if (trailed[W]) L.push(`${josa(tn(W), '은', '는')} 끌려가던 경기를 뒤집은 역전승이다.`);
    if (decider && !decider.et && decider.m >= 85) L.push(`${decider.m}분 ${nm(decider.p)}의 골이 승부를 갈랐다.`);
  }
  const conc = [gb, ga];
  for (const sd of [0, 1]) { const sv = T[1 - sd].sav || 0; if (conc[sd] === 0 && sv >= 4) { const gk = (d.ln[sd] || []).find(x => x.start); L.push(`${tn(sd)} 골키퍼${gk ? ' ' + nm(gk.id) : ''}의 선방이 무실점을 지켰다.`); } }
  if (big[0] + big[1] >= 4 && Math.abs(big[0] - big[1]) >= 2) { const hb = big[0] > big[1] ? 0 : 1; L.push(`빅 찬스는 ${tn(hb)} ${big[hb]}회, ${tn(1 - hb)} ${big[1 - hb]}회.`); }
  // 최고 평점
  let mvp = null; for (let sd = 0; sd < 2; sd++) for (const x of d.ln[sd] || []) if (x.rt && (!mvp || x.rt > mvp.rt)) mvp = { id: x.id, rt: x.rt, s: sd };
  if (mvp) L.push(`최고 평점은 ${nm(mvp.id)} (${mvp.rt.toFixed(1)}).`);
  return rows.concat(L);
}

// it: 티커 항목 배열에 해설(cm)·경기 전 소개(intro)를 더한다
U.tkExtra = function (it, X) {
  const { o, d, M, K, tn, nm, end, half, mdate } = X, S = X.s, w = S.w, r = C.seeded('tk|' + K);
  const add = (m, t, s, ord) => it.push({ k: 'cm', m, t, s, ord: ord != null ? ord : .2 });
  const busy = new Set(it.filter(x => x.m > 0 && !x.et).map(x => x.m)); for (const x of it) if (!x.et && (x.k === 'goal' || x.k === 'pkf')) { busy.add(x.m - 1); busy.add(x.m + 1); } // v79.8: 골 장면 앞뒤 1분은 비운다
  const freeMin = (lo, hi) => { for (let k = 0; k < 12; k++) { const m = Math.round(lo + r() * (hi - lo)); if (!busy.has(m)) { busy.add(m); return m; } } return Math.round(lo + r() * (hi - lo)); };
  // ---- 경기 전 소개 ----
  let t0 = -6;
  const intro = (x) => { x.k = 'intro'; x.m = 0; x.ord = -3; x.t0 = t0; t0 += 1.2; it.push(x); };
  const ctx = o.ctx || {}, lid = ctx.lg || (o.nat ? null : null);
  const venue = o.nat ? '' : ((w.clubs[o.a] || {}).stadium || '');
  intro({ h: '경기 전', rows: [`${o.title || ''}`.replace(/\s*live\b/i, '').trim(), `${tn(0)} 대 ${tn(1)}${venue ? ` · ${venue}` : ''}. ${o.nat ? '국가의 자존심이 걸린 경기.' : '홈 팀 ' + josa(tn(0), '이', '가') + ' 먼저 경기장에 들어선다.'}`] });
  for (const sd of [0, 1]) {
    const id = sd ? o.b : o.a, rows = [];
    if (!o.nat) {
      const c = w.clubs[id] || {}, lg = lid || c.lg, stn = lg ? standing(S, lg, id, mdate) : null;
      if (stn && stn.p > 0) rows.push(`리그 ${stn.pos}위 · ${stn.p}경기 승점 ${stn.pts}`);
      const f = formOf(S, id, mdate); if (f.length) { const wn = f.filter(x => x === '승').length; rows.push(`최근 ${f.length}경기 ${f.join(' ')}${wn >= 4 ? ' — 기세가 좋다' : wn === 0 && f.length >= 3 ? ' — 승리가 필요하다' : ''}`); }
      if (M && M.fm && M.fm[sd]) rows.push(`포메이션 ${M.fm[sd]}`); else if (d.fm && d.fm[sd]) rows.push(`포메이션 ${d.fm[sd]}`);
    } else if (C.natName) rows.push(`${C.natName(id)} 대표팀`);
    const km = keyMan(S, d, sd, nm, o.nat ? null : id, mdate); if (km) rows.push(km);
    const me = (d.ln && d.ln[sd] || []).find(x => x.id === 'ME'), bn = d.bn && d.bn[sd] && d.bn[sd].includes('ME');
    if (me) rows.push(me.start ? '내 선수: 선발 출전' : '내 선수: 벤치에서 출발');
    else if (bn) rows.push('내 선수: 교체 명단');
    intro({ s: sd, rows, tag: sd ? '원정' : '홈' });
  }
  // ---- 경기 중 해설 ----
  const pos = M && M.POS ? M.POS : null, HH = M && M.H ? M.H : null;
  add(1, pickR(r, [`주심의 휘슬과 함께 경기가 시작된다. ${josa(tn(0), '이', '가')} 킥오프.`, `경기 시작! 양 팀 모두 조심스럽게 탐색전을 벌인다.`, `킥오프. 초반 주도권 싸움이 치열하다.`]), null, -.5);
  if (pos) {
    const p1 = pos[0][0], lead = p1 >= 55 ? 0 : p1 <= 45 ? 1 : -1;
    add(freeMin(14, 20), lead < 0 ? `전반 15분, 점유율 ${p1}% 대 ${100 - p1}%. 어느 쪽도 흐름을 잡지 못했다.` : `${josa(tn(lead), '이', '가')} 공을 오래 쥐고 있다. 점유율 ${lead ? 100 - p1 : p1}%.`, lead < 0 ? null : lead);
    add(freeMin(30, 36), pickR(r, [`중원 싸움이 계속된다. 양 팀 모두 빈 공간을 찾지 못하고 있다.`, `${josa(tn(r() < .5 ? 0 : 1), '이', '가')} 측면을 집요하게 두드린다.`, `템포가 조금 떨어졌다. 패스를 돌리며 기회를 엿본다.`]));
    if (half) { const p2 = pos[1][0], l2 = p2 >= 55 ? 0 : p2 <= 45 ? 1 : -1; add(46, `후반 시작. ${l2 < 0 ? '양 팀 모두 변화를 주며 나선다.' : josa(tn(l2), '이', '가') + ' 후반 초반부터 밀어붙인다.'}`, l2 < 0 ? null : l2, -.4);
      add(freeMin(60, 66), pickR(r, [`한 시간이 지났다. 벤치가 바빠지기 시작한다.`, `체력 싸움이 시작됐다. 압박 강도가 조금씩 떨어진다.`, `경기 흐름이 빨라졌다. 공수 전환이 잦다.`]));
      const sc = (t) => { let a = 0, b = 0; for (const e of d.ev || []) if ('gpo'.includes(e.k) && e.m <= t) { if (e.s === 0) a++; else b++; } return [a, b]; };
      const [a80, b80] = sc(80); add(freeMin(80, 85), a80 === b80 ? '남은 10분, 균형을 깰 한 방이 필요하다.' : `${josa(tn(a80 > b80 ? 1 : 0), '이', '가')} 총공세에 나선다. ${josa(tn(a80 > b80 ? 0 : 1), '은', '는')} 걸어 잠근다.`, a80 === b80 ? null : (a80 > b80 ? 1 : 0));
      add(90, `추가 시간은 ${2 + Math.floor(r() * 5)}분.`, null, .1); }
  }
  // 경기 종료 요약 (종료 알림 바로 뒤)
  { const rows = summary(X, r); if (rows) it.push({ k: 'intro', h: '경기 요약', rows, m: end, ord: 6, t0: (end || 90) + .06 }); }
  // 코너킥·반칙·오프사이드 (기록된 수만큼, 반 안에서 고르게)
  if (HH) for (let hh = 0; hh < 2; hh++) for (const sd of [0, 1]) {
    const T = HH[hh][sd] || {}, lo = hh ? 47 : 2, hi = hh ? 89 : 44;
    for (let k = 0; k < (T.corn || 0); k++) add(freeMin(lo, hi), pickR(r, [`${tn(sd)}의 코너킥. 수비가 머리로 걷어낸다.`, `${tn(sd)} 코너킥, 골키퍼가 뛰어나와 잡아낸다.`, `${tn(sd)}의 코너킥이 짧게 연결되지만 흐름이 끊긴다.`, `${tn(sd)}, 코너킥을 얻어낸다.`]), sd);
    const nf = Math.round((T.foul || 0) * .35); for (let k = 0; k < nf; k++) add(freeMin(lo, hi), pickR(r, [`${tn(sd)}의 반칙. 상대 역습을 끊는다.`, `거친 몸싸움, 주심이 ${tn(sd)}의 반칙을 선언한다.`, `${tn(sd)} 선수의 늦은 태클. 프리킥이 주어진다.`]), sd);
    const no = Math.min(3, T.offs || 0); for (let k = 0; k < no; k++) add(freeMin(lo, hi), pickR(r, [`${tn(sd)}의 침투, 그러나 오프사이드 깃발이 올라간다.`, `오프사이드. ${tn(sd)}의 공격이 무산된다.`]), sd);
  }
};
})(window);
