// 이적 사건(events.json) → 게임 반영 목록 (data_mv26.js)
// 규칙: 2026 여름이 최신(같은 창이면 날짜순, 임대 복귀가 먼저) · 게임 안 선수는 마지막 행선지로 이동(임대면 원소속 표시)
//       게임에 없는 선수는 행선지 구단이 게임에 있을 때만 새로 넣는다 (나이·포지션 정보가 있는 Transfermarkt 행이 있어야 함)
global.SKIP_MV26 = 1;
const { C } = require('../../load.js');
const fs = require('fs');
const F = global.FC27, w = C.buildWorld();
const E = JSON.parse(fs.readFileSync(__dirname + '/events.json', 'utf8'));
const fold = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/ø/g, 'o').replace(/ı/g, 'i').replace(/ł/g, 'l').replace(/ß/g, 'ss').replace(/æ/g, 'ae').replace(/đ/g, 'd').replace(/&/g, ' and ').replace(/[^a-z0-9 ]/g, ' ').replace(/\s+/g, ' ').trim();
// ---------- 구단 이름 → ID ----------
const STOP = new Set(['fc', 'afc', 'cf', 'sc', 'ac', 'as', 'cd', 'sv', 'vfl', 'vfb', 'fk', 'sk', 'bk', 'if', 'ik', 'club', 'de', 'the', 'and', 'calcio', 'football', 'futbol', 'futebol', 'clube', 'sad', 'ssd', 'spa', 'srl', 'ca', 'cr', 'ec', 'se', 'aa', 'sd', 'ud', 'rc', 'rcd', 'fsv', 'tsv', 'tsg', 'bsc', 'us', 'ss', 'ssc', 'acf', 'kv', 'krc', 'rsc', 'kaa', 'ksc', 'nk', 'hnk', 'gnk', 'pfc', 'fcsb', 'cs', 'csd', 'ad', 'gd', 'kf', 'fksk', 'jk', 'ifk', 'aik', 'bv', 'sl', 'cp', 'sp', 'f', 'c', 'd', 'and', 'ii', 'b', 'u19', 'u21', 'u23', 'reserves', 'youth']);
const ALIAS = { 'manchester united': 'ENG_MUN', 'manchester utd': 'ENG_MUN', 'man utd': 'ENG_MUN', 'manchester city': 'ENG_MCI', 'man city': 'ENG_MCI', 'tottenham hotspur': 'ENG_TOT', 'tottenham': 'ENG_TOT', 'spurs': 'ENG_TOT', 'nottingham forest': 'ENG_NFO', "nott'm forest": 'ENG_NFO', 'wolverhampton wanderers': 'ENG_WOL', 'wolves': 'ENG_WOL', 'brighton and hove albion': 'ENG_BHA', 'brighton': 'ENG_BHA', 'west ham united': 'ENG_WHU', 'west ham': 'ENG_WHU', 'newcastle united': 'ENG_NEW', 'newcastle': 'ENG_NEW', 'aston villa': 'ENG_AVL', 'crystal palace': 'ENG_CRY', 'afc bournemouth': 'ENG_BOU', 'bournemouth': 'ENG_BOU', 'leeds united': 'ENG_LEE', 'leeds': 'ENG_LEE', 'chelsea': 'ENG_CHE', 'arsenal': 'ENG_ARS', 'liverpool': 'ENG_LIV', 'everton': 'ENG_EVE', 'fulham': 'ENG_FUL', 'brentford': 'ENG_BRE', 'sunderland': 'ENG_SUN', 'burnley': 'ENG_BUR',
  'real madrid': 'ESP_RMA', 'fc barcelona': 'ESP_BAR', 'barcelona': 'ESP_BAR', 'atletico madrid': 'ESP_ATM', 'atletico de madrid': 'ESP_ATM', 'bayern munich': 'GER_FCB', 'fc bayern munich': 'GER_FCB', 'bayern munchen': 'GER_FCB', 'borussia dortmund': 'GER_BVB', 'paris saint germain': 'FRA_PSG', 'psg': 'FRA_PSG', 'inter': 'ITA_INT', 'inter milan': 'ITA_INT', 'internazionale': 'ITA_INT', 'ac milan': 'ITA_MIL', 'milan': 'ITA_MIL', 'juventus': 'ITA_JUV', 'napoli': 'ITA_NAP', 'ssc napoli': 'ITA_NAP', 'as roma': 'ITA_ROM', 'roma': 'ITA_ROM', 'lazio': 'ITA_LAZ', 'ss lazio': 'ITA_LAZ', 'benfica': 'POR_SLB', 'sl benfica': 'POR_SLB', 'fc porto': 'POR_FCP', 'porto': 'POR_FCP', 'sporting cp': 'POR_SCP', 'sporting lisbon': 'POR_SCP', 'ajax': 'NED_AJA', 'psv eindhoven': 'NED_PSV', 'psv': 'NED_PSV', 'feyenoord': 'NED_FEY', 'celtic': 'SCO_CEL', 'rangers': 'SCO_RAN', 'galatasaray': 'TUR_GS', 'fenerbahce': 'TUR_FB', 'al hilal': null, 'al nassr': null, 'racing santander': 'ESP_RAC', 'racing de santander': 'ESP_RAC', 'real racing club': 'ESP_RAC', 'deportivo la coruna': 'ESP_DEP', 'deportivo a coruna': 'ESP_DEP', 'deportivo': 'ESP_DEP', 'sporting gijon': 'ESP_SPG', 'real sporting': 'ESP_SPG', 'sporting kansas city': 'USA_SKC', 'new york red bulls': 'USA_NYR', 'new england revolution': 'USA_NE', 'vancouver whitecaps': 'USA_VAN', 'vancouver whitecaps fc': 'USA_VAN', 'vitoria guimaraes': 'POR_VSC', 'vitoria guimaraes sc': 'POR_VSC', 'west bromwich albion': 'ENG_WBA', 'tigres uanl': 'MEX_TIG', 'sint truiden': 'BEL_STV', 'sint truidense': 'BEL_STV', 'union sg': 'BEL_USG', 'union saint gilloise': 'BEL_USG', 'charleroi': 'BEL_CHA', 'rapid bucuresti': 'ROU_RAP', 'rapid bucharest': 'ROU_RAP', 'fc copenhagen': 'DEN_FCK', 'copenhagen': 'DEN_FCK', 'real oviedo': 'ESP_OVI', 'real valladolid': 'ESP_VLL', 'celta vigo': 'ESP_CEL', 'celta de vigo': 'ESP_CEL', 'alaves': 'ESP_ALA', 'deportivo alaves': 'ESP_ALA' };
const idx = []; const fcEn = {}; for (const c of F.clubs) fcEn[c[0]] = c[6];
for (const id in w.clubs) { const c = w.clubs[id]; if (id.endsWith('_B') || c.parent || (!c.lg && !c.other)) continue; idx.push([id, [fold(c.en || ''), fold(fcEn[id] || ''), fold(c.name || '')].filter(Boolean), c]); }
const GEN = new Set(['city', 'united', 'town', 'athletic', 'atletico', 'atletica', 'real', 'sporting', 'inter', 'internacional', 'deportivo', 'deportes', 'racing', 'union', 'olympique', 'olympic', 'dynamo', 'dinamo', 'lokomotiv', 'spartak', 'rovers', 'county', 'wanderers', 'albion', 'borough', 'rapid', 'red', 'bull', 'bulls', 'star', 'new', 'san', 'santa', 'st', 'saint', 'nacional', 'national', 'academy', 'sport', 'sports', 'royal', 'stade', 'stadium', 'fortuna', 'hapoel', 'maccabi', 'beitar', 'al', 'el', 'la', 'le', 'los', 'las', 'del', 'do', 'da', 'di', 'cska', 'zenit', 'politehnica', 'unirea', 'universitatea', 'petrolul', 'hellas', 'young', 'boys', 'united', 'esporte', 'nautico', 'america', 'independiente', 'universidad', 'catolica', 'central', 'north', 'south', 'east', 'west', 'fc', 'vitoria', 'gremio', 'estudiantes', 'juventud', 'alianza', 'defensor', 'progreso', 'liverpool', 'arsenal', 'chelsea']);
const toks = s => fold(s).split(' ').filter(t => t && !STOP.has(t) && !/^\d+$/.test(t));
const CNT = { England: 'ENG', Spain: 'ESP', Italy: 'ITA', Germany: 'GER', France: 'FRA', Portugal: 'POR', Netherlands: 'NED', Belgium: 'BEL', Scotland: 'SCO', Turkey: 'TUR', Austria: 'AUT', Switzerland: 'SUI', Denmark: 'DEN', Poland: 'POL', Romania: 'ROU', Sweden: 'SWE', Norway: 'NOR', 'Saudi Arabia': 'KSA', 'USA / Canada (MLS)': 'USA', Argentina: 'ARG', Mexico: 'MEX', 'South Korea': 'KOR', China: 'CHN', Australia: 'AUS', India: 'IND', Brazil: 'BRA', Japan: 'JPN', Greece: 'GRE', Russia: 'RUS', Ukraine: 'UKR', Chile: 'CHI', Uruguay: 'URU', Finland: 'FIN', Hungary: 'HUN', 'Czech Republic': 'CZE', Wales: 'WAL', Belarus: 'BLR' };
const memo = new Map(); var VOTE0; let VOTE = new Map();
function club(name, nat) { const f = fold(name); if (!f) return null; const k = f + '|' + (nat || ''); if (memo.has(k)) return memo.get(k);
  let r = null;
  if (ALIAS[f] !== undefined && (ALIAS[f] === null || w.clubs[ALIAS[f]])) r = ALIAS[f];
  else if (VOTE.has(f) && (!nat || w.clubs[VOTE.get(f)].nat === nat || nat === 'USA')) r = VOTE.get(f);
  else { const ex = idx.filter(([, ns]) => ns.includes(f)); if (ex.length === 1) r = ex[0][0]; else if (ex.length > 1) { const x = ex.find(q => !nat || q[2].nat === nat); r = x ? x[0] : null; }
    if (!r) { const tq = toks(name).filter(t => !/^(u\d\d|ii|b)$/.test(t)); if (tq.length && !/\b(u1\d|u2\d|ii|b team|reserves|youth|women|jong)\b/i.test(name)) { let best = [], bs = [0, 0];
      for (const [id, ns, c] of idx) for (const n of ns) { const tc = n.split(' ').filter(t => t && !STOP.has(t) && !/^\d+$/.test(t)); if (!tc.length) continue; const shT = tq.filter(t => tc.some(u => u === t || (Math.min(u.length, t.length) >= 4 && (u.startsWith(t) || t.startsWith(u))))); if (!shT.some(t => !GEN.has(t))) continue;
        const sc = [shT.length / Math.min(tq.length, tc.length), shT.length / Math.max(tq.length, tc.length)]; const cmp = sc[0] - bs[0] || sc[1] - bs[1];
        if (cmp > 1e-9) { bs = sc; best = [[id, c]]; } else if (Math.abs(cmp) < 1e-9 && !best.some(b => b[0] === id)) best.push([id, c]); }
      if (bs[0] >= .99) { const b2 = nat ? best.filter(b => b[1].nat === nat || (nat === 'USA' && b[1].nat === 'CAN')) : best; if (b2.length === 1) r = b2[0][0]; else if (!nat && best.length === 1) r = best[0][0]; } } } }
  memo.set(k, r); return r; }
// 행선지가 게임 구단일 '가능성'만 있어도 게임 밖으로 빼지 않는다 (특징 있는 단어가 하나라도 겹치면)
const loose = name => { const tq = toks(name).filter(t => !GEN.has(t) && t.length > 2); if (!tq.length) return true; for (const [, ns] of idx) for (const n of ns) if (n.split(' ').some(t => tq.includes(t))) return true; return false; };
// ---------- 선수 색인 ----------
const refDay = Date.UTC(2026, 7, 1) / 864e5 - Date.UTC(2000, 0, 1) / 864e5;
const where = new Map(); const put = (e, cid) => { const n = fold(C.pName(w, e)); if (!where.has(n)) where.set(n, []); where.get(n).push([e, cid]); };
for (const id in w.clubs) for (const e of w.clubs[id].sq || []) if (typeof e[0] === 'number') put(e, id);
for (const e of w.fa || []) put(e, 'FA');
const sur = new Map(); for (const [n, L] of where) { const t = n.split(' '); const s = t[t.length - 1]; if (!sur.has(s)) sur.set(s, []); for (const x of L) sur.get(s).push([n, ...x]); }
// ---------- 구단 이름 투표: 이 이름의 구단에서 '떠난' 선수들이 지금 게임에서 어느 구단에 있는지 (FC27 스냅샷이 이적시장 뒤라 들어온 선수도 함께)
{ const V = new Map(); const vote = (nm, cid, wt) => { const f = fold(nm); if (!f || !cid || cid === 'FA') return; if (!V.has(f)) V.set(f, new Map()); const m = V.get(f); m.set(cid, (m.get(cid) || 0) + wt); };
  for (const x of E) { const L = where.get(fold(x[0])); if (!L || L.length !== 1) continue; const [e0, cur] = L[0]; if (x[7] === 'x' || cur === 'FA') continue;
    if (x[1] != null && Math.abs(e0[3] - x[1]) > 1) continue; // 나이가 다르면 동명이인
    const cn = CNT[x[10]]; if (x[13] === 'i' && cn && w.clubs[cur].nat !== cn && !(cn === 'USA' && w.clubs[cur].nat === 'CAN')) continue; // 그 나라 구단 페이지인데 다른 나라 구단이면 무시
    vote(x[9], cur, 1); }
  for (const [f, m] of V) { const arr = [...m].sort((a, b) => b[1] - a[1]), tot = arr.reduce((a, b) => a + b[1], 0); if (arr[0][1] >= 2 && arr[0][1] / tot >= .6) VOTE.set(f, arr[0][0]); }
  memo.clear(); console.log('votes', VOTE.size); }
const NATC = { Brazil: 'BRA', Argentina: 'ARG', Japan: 'JPN', Korea: 'KOR', 'Korea, South': 'KOR', China: 'CHN', Colombia: 'COL', Uruguay: 'URU', Egypt: 'EGY', Thailand: 'THA', Israel: 'ISR', Portugal: 'POR', Serbia: 'SRB', 'South Africa': 'RSA', Spain: 'ESP', Chile: 'CHI', 'Saudi Arabia': 'KSA', Croatia: 'CRO', Cyprus: 'CYP', Finland: 'FIN', India: 'IND', Qatar: 'QAT', Nigeria: 'NGA', France: 'FRA', 'United Arab Emirates': 'UAE', Ghana: 'GHA', Paraguay: 'PAR', "Cote d'Ivoire": 'CIV', Lithuania: 'LTU', Greece: 'GRE', Morocco: 'MAR', 'Bosnia-Herzegovina': 'BIH', Netherlands: 'NED', Senegal: 'SEN', Cameroon: 'CMR', Venezuela: 'VEN', Sweden: 'SWE', England: 'ENG', Montenegro: 'MNE', Germany: 'GER', 'Guinea-Bissau': 'GNB', Australia: 'AUS', 'Cape Verde': 'CPV', Algeria: 'ALG', Angola: 'ANG', Tunisia: 'TUN', Ecuador: 'ECU', Slovenia: 'SVN', Ukraine: 'UKR', Belgium: 'BEL', Romania: 'ROU', Denmark: 'DEN', 'DR Congo': 'COD', 'The Gambia': 'GAM', Poland: 'POL', Guinea: 'GUI', Austria: 'AUT', 'United States': 'USA', Canada: 'CAN', Albania: 'ALB', Italy: 'ITA', Switzerland: 'SUI', Bulgaria: 'BUL', Georgia: 'GEO', 'North Macedonia': 'MKD', Mexico: 'MEX', Norway: 'NOR', Peru: 'PER', Iran: 'IRN', Russia: 'RUS', 'Burkina Faso': 'BFA', Hungary: 'HUN', Jamaica: 'JAM', Armenia: 'ARM', Scotland: 'SCO', Belarus: 'BLR', Kosovo: 'KOS', Türkiye: 'TUR', Turkey: 'TUR', Iceland: 'ISL', 'Czech Republic': 'CZE', Slovakia: 'SVK', Wales: 'WAL', Ireland: 'IRL', Mali: 'MLI', Ireland: 'IRL', 'Northern Ireland': 'NIR', Luxembourg: 'LUX', Latvia: 'LVA', Estonia: 'EST', Moldova: 'MDA', Bolivia: 'BOL', 'Costa Rica': 'CRC', Honduras: 'HON', Panama: 'PAN', Zambia: 'ZAM', Zimbabwe: 'ZIM', Togo: 'TOG', Benin: 'BEN', Gabon: 'GAB', Congo: 'CGO', Iraq: 'IRQ', Syria: 'SYR', Jordan: 'JOR', Uzbekistan: 'UZB', Kazakhstan: 'KAZ', Azerbaijan: 'AZE', 'New Zealand': 'NZL', Haiti: 'HAI', Suriname: 'SUR', Curacao: 'CUW', Kenya: 'KEN', Uganda: 'UGA', Mozambique: 'MOZ', Madagascar: 'MAD', Mauritania: 'MTN', Libya: 'LBY', Palestine: 'PLE', Lebanon: 'LBN', Indonesia: 'IDN', Philippines: 'PHI', Malaysia: 'MAS', Vietnam: 'VIE', Malta: 'MLT', 'Faroe Islands': 'FRO', 'Equatorial Guinea': 'EQG', Comoros: 'COM', 'Central African Republic': 'CTA', 'Sierra Leone': 'SLE', Liberia: 'LBR', Burundi: 'BDI', Rwanda: 'RWA', Tanzania: 'TAN', Sudan: 'SDN', Niger: 'NIG', Chad: 'CHA', 'Trinidad and Tobago': 'TRI', 'Dominican Republic': 'DOM', Cuba: 'CUB', 'El Salvador': 'SLV', Guatemala: 'GUA', Nicaragua: 'NCA', Oman: 'OMA', Bahrain: 'BHR', Kuwait: 'KUW', Pakistan: 'PAK' };
// ---------- 사건 정리 ----------
const byP = new Map(); E.forEach((x, i) => { const k = fold(x[0]); if (!byP.has(k)) byP.set(k, []); byP.get(k).push(Object.assign(x.slice(), { i })); });
const TO = { r: 0, p: 1, t: 2, f: 2, l: 3, x: 4 };
const OUTW = /tbd|unattached|without|career break|unknown|retired|free agent|ohne verein|vereinslos|^$|released/i;
const moves = [], adds = [], stat = { matched: 0, moved: 0, loanfix: 0, out: 0, retire: 0, fa: 0, add: 0, ambig: 0, noinfo: 0, nodest: 0, same: 0 }, log = [];
const POS = { GK: 'GK', CB: 'CB', LB: 'LB', RB: 'RB', DM: 'DM', CM: 'CM', AM: 'AM', LM: 'LW', RM: 'RW', LW: 'LW', RW: 'RW', CF: 'ST', SS: 'AM', ST: 'ST' };
for (const [k, L] of byP) {
  L.sort((a, b) => a[5] - b[5] || ((a[6] || 0) && (b[6] || 0) ? a[6] - b[6] : 0) || TO[a[7]] - TO[b[7]] || a.i - b.i);
  const last = L[L.length - 1], info = L.find(x => x[1] != null && x[2]) || null;
  const evs = L.map(x => ({ to: x[9], fr: x[8], ty: x[7], cty: CNT[x[10]], tid: x[9] === '#RETIRED' ? '#X' : club(x[9], x[13] === 'i' ? CNT[x[10]] : null), fid: club(x[8], x[13] === 'o' ? CNT[x[10]] : null) }));
  let lastE = evs[evs.length - 1];
  // 2025/26 겨울 임대는 (끝나는 날이 2026년 7월 이후로 적혀 있지 않으면) 6월 30일에 끝났다 → 원소속으로
  { const lx = L[L.length - 1]; if (lx[7] === 'l' && lx[5] === 0 && !(lx[12] && lx[12] > 739812)) lastE = Object.assign({}, lastE, { ty: 'r', tid: lastE.fid, to: lastE.fr }); }
  let cand = where.get(k) || [];
  const ids = new Set(evs.flatMap(e => [e.tid, e.fid]).filter(Boolean));
  if (cand.length > 1) { const c2 = cand.filter(x => ids.has(x[1])); cand = c2.length ? c2 : (info ? cand.filter(x => Math.abs(x[0][3] - info[1]) <= 1) : []); }
  if (!cand.length) { // 이름 표기가 다를 수 있다: 성 + 나이(±1) + 관련 구단으로 한 번 더
    const t = k.split(' '), s = t[t.length - 1], S0 = (sur.get(s) || []).filter(x => ids.has(x[2]) && (!info || Math.abs(x[1][3] - info[1]) <= 1) && x[0][0] === k[0]);
    if (S0.length === 1) cand = [[S0[0][1], S0[0][2]]]; }
  if (cand.length > 1) { stat.ambig++; continue; }
  // 동명이인 방지: 지금 구단이 사건에 나오는 구단이거나, 나이(±1)가 맞아야 같은 선수로 본다
  const natOk = e0 => { if (!info) return false; const c0 = NATC[info[3]] || (/^[A-Z]{3}$/.test(info[3]) ? info[3] : null); return !!c0 && F.P[e0[0]][5] === c0; };
  if (cand.length === 1 && !ids.has(cand[0][1]) && !(k.split(' ').length >= 2 && info && Math.abs(cand[0][0][3] - info[1]) <= 1 && natOk(cand[0][0]))) { stat.namesake = (stat.namesake || 0) + 1; cand = []; if (where.has(k)) continue; }
  if (cand.length === 1) { const [e, cur] = cand[0], fc = F.P[e[0]][0];
    // 이 선수의 사건만: 나이가 적힌 행은 나이(±1)가 맞아야 하고, 그 사건 중 하나는 지금 구단을 거쳐야 한다 (동명이인 섞임 방지)
    const mine = L.map((x, j) => [x, evs[j]]).filter(([x]) => x[1] == null || Math.abs(x[1] - e[3]) <= 1);
    if (!mine.length || !mine.some(([, v]) => v.tid === cur || v.fid === cur || (cur === 'FA'))) { stat.namesake = (stat.namesake || 0) + 1; continue; }
    const mx = mine[mine.length - 1][0]; let lastE = mine[mine.length - 1][1];
    if (mx[7] === 'l' && mx[5] === 0 && !(mx[12] && mx[12] > 739812)) lastE = Object.assign({}, lastE, { ty: 'r', tid: lastE.fid, to: lastE.fr });
    stat.matched++;
    if (lastE.tid === '#X') { if (ids.has(cur) || cur === 'FA') { moves.push([fc, 0, 'x', 0]); stat.retire++; } continue; }
    if (lastE.tid) { const loan = lastE.ty === 'l', par = loan ? (lastE.fid || e[7] || (cur !== 'FA' ? cur : 0)) : 0;
      if (lastE.tid !== cur) { moves.push([fc, lastE.tid, loan ? 'l' : lastE.ty === 'f' ? 'f' : 't', par && par !== lastE.tid ? par : 0]); stat.moved++; log.push(`${F.P[e[0]][1]}: ${cur} → ${lastE.tid}${loan ? ' (임대, 원소속 ' + par + ')' : ''}`); }
      else if (loan && par && e[7] !== par && par !== cur) { moves.push([fc, cur, 'l', par]); stat.loanfix++; }
      else if (!loan && e[7] && lastE.ty !== 'l') { moves.push([fc, cur, 't', 0]); stat.loanfix++; }
      else stat.same++;
      continue; }
    // 행선지 구단이 게임에 없음: 지금 구단에서 떠난 게 맞을 때만 정리 (무소속·은퇴면 무소속 명단으로, 다른 나라 구단이면 게임 밖으로)
    if (lastE.fid && lastE.fid === cur) { if (OUTW.test(lastE.to)) { moves.push([fc, 0, 'fa', 0]); stat.fa++; } else if (!loose(lastE.to)) { moves.push([fc, 0, 'o', 0]); stat.out++; log.push(`${F.P[e[0]][1]}: ${cur} → 게임 밖 (${lastE.to})`); } }
    else stat.nodest++;
    continue; }
  // 게임에 없는 선수: 행선지 구단이 게임에 있을 때만 추가
  if (!lastE.tid || lastE.tid === '#X') continue;
  if (!info) { stat.noinfo++; continue; }
  const T = w.clubs[lastE.tid]; if (!T || T.parent) continue;
  { // 표기만 다른 같은 선수일 수 있다: 행선지·출발 구단에 성(또는 이름 첫 단어)과 나이(±1)가 같은 선수가 있으면 넣지 않는다
    const tk = k.split(' '), keys = new Set([tk[0], tk[tk.length - 1]].filter(x => x.length > 2)); let dup = false;
    for (const cid of [lastE.tid, lastE.fid].filter(Boolean)) for (const e of (w.clubs[cid] || {}).sq || []) { if (typeof e[0] !== 'number') continue; const n2 = fold(F.P[e[0]][1]).split(' '); if (n2.some(t => keys.has(t)) && Math.abs(e[3] - info[1]) <= 1) dup = true; }
    if (dup) { stat.dup = (stat.dup || 0) + 1; continue; } }
  const mvS = String(info[4] || ''), mvv = /([\d.]+)\s*([mk])/i.exec(mvS.replace(/,/g, '')), val = mvv ? Math.round(+mvv[1] * (mvv[2].toLowerCase() === 'm' ? 1e6 : 1e3)) : 0;
  adds.push({ n: last[0], age: info[1], pos: POS[info[2]] || POS[String(info[2]).toUpperCase()] || 'CM', nat: info[3], val, club: lastE.tid, loan: lastE.ty === 'l' ? (lastE.fid || 0) : 0 }); stat.add++;
}
console.log(JSON.stringify(stat));
fs.writeFileSync(__dirname + '/moves.json', JSON.stringify({ moves, adds }));
fs.writeFileSync(__dirname + '/log.txt', log.join('\n'));
for (const n of ['Carlos Baleba', 'Emiliano Martínez']) console.log(n, JSON.stringify(moves.filter(m => F.P.find(p => p[0] === m[0])[1] === n)));
if (process.env.DBG) for (const n of process.env.DBG.split(";")) console.log(n, "=>", club(n), VOTE.get(fold(n)));
process.exit(0);
