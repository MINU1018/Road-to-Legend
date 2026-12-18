# 모바일 폭 점검 (v81.2~) — 저장된 게임이 있는 브라우저 프로필로 모든 탭·하위 탭·구단·설정 화면을 돌며
# 화면 오른쪽 밖으로 나간 요소(박스·글자), 페이지 전체 폭 넘침, 좌우 여백 어긋남(ASYM)을 찾는다. 출력이 'errs []' 한 줄이면 통과.
# 사용: W=390 PROF=<playwright 프로필> URL=http://localhost:8765/index.html python3 tools/mobile_audit.py
#   ONLY=career,profile/fin 로 일부만 · SETUP=<js 파일> 로 점검 전 상태를 채울 수 있다 · ZOOM=0.9 로 설정의 '화면 배율' 90%
import asyncio, sys, json, os
from playwright.async_api import async_playwright
AUD = r'''async () => {
  const W = document.documentElement.clientWidth, sleep = ms => new Promise(r => setTimeout(r, ms));
  const S = TCUI.S ? TCUI.S() : null;
  try { const L = TC.WCL.of(window.__S || TCUI.st.S || TCG.S || S); } catch (e) {}
  const path = el => { const a = []; for (let e = el; e && e !== document.body && a.length < 4; e = e.parentElement) a.unshift(e.tagName.toLowerCase() + (e.className && typeof e.className === 'string' ? '.' + e.className.trim().split(/\s+/).slice(0, 2).join('.') : '')); return a.join('>'); };
  const clipOk = el => { if (el.closest('svg') || el.closest('.wm')) return true; for (let e = el.parentElement; e && e !== document.body; e = e.parentElement) { const cs = getComputedStyle(e); if (/(auto|scroll)/.test(cs.overflowX)) { const r = e.getBoundingClientRect(); if (r.right <= W + 1) return true; } } return false; };
  const scan = () => { const bad = new Map(); const root = document.body;
    for (const el of root.querySelectorAll('*')) { const r = el.getBoundingClientRect(); if (!r.width || !r.height) continue; if (getComputedStyle(el).position === 'fixed') continue;
      { const cs = getComputedStyle(el); if (cs.overflowX === 'visible' && el.scrollWidth > el.clientWidth + 2 && el.clientWidth && r.left + el.scrollWidth > W + 2 && !clipOk(el) && !el.querySelector('*')) { const p = 'TXT ' + path(el); if (!bad.has(p)) bad.set(p, Math.round(r.left + el.scrollWidth - W) + ' ' + (el.innerText || '').trim().slice(0, 30)); } }
      if (r.right > W + 2 && r.left < W) { if (clipOk(el)) continue; const p = path(el); if (!bad.has(p)) bad.set(p, Math.round(r.right - W) + ' ' + (el.innerText || '').trim().slice(0, 30).replace(/\n/g, ' ')); } }
    { const wr = document.querySelector('main .wrap'); if (wr) { const q = wr.getBoundingClientRect(); if (Math.abs(q.left - (W - q.right)) > 2) bad.set('ASYM main .wrap', Math.round(q.left) + '~' + Math.round(q.right) + ' / ' + W); } } const de = document.documentElement; if (de.scrollWidth > W + 1 || innerWidth > W + 1) bad.set('DOC', 'scrollW ' + de.scrollWidth + ' innerW ' + innerWidth + ' clientW ' + W); return [...bad.entries()].slice(0, 6); };
  const TABSEL = '.seg>button,.pftabs button,.etabs button,.ctabs button,.mtabs button,.stabs button,.wcptabs button,.tabs>button';
  const visit = async (name, go) => { go(); await sleep(600); let b = scan(); if (b.length) window.__out[name] = b;
    const n = document.querySelectorAll(TABSEL).length;
    for (let i = 0; i < Math.min(n, 14); i++) { const bs = document.querySelectorAll(TABSEL); const bt = bs[i]; if (!bt || bt.disabled) continue; const lab = (bt.innerText || '').trim().slice(0, 14);
      try { bt.click(); } catch (e) { continue; } await sleep(450); b = scan(); if (b.length) window.__out[name + ' / ' + lab] = b; go(); await sleep(350); } };
  window.__visit = visit; return 1; const tabs = ['career', 'txc', 'club', 'mfind', 'cards', 'news', 'sched', 'wsim', 'table', 'hist', 'rank', 'txm', 'db', 'ach', 'records', 'attrs', 'value', 'trophies', 'dc', 'mx', 'stats', 'guide'];
  for (const t of tabs) { try { await visit(t, () => TCUI.setTab(t)); } catch (e) { out[t] = 'ERR ' + e.message; } }
  for (const k of ['pf', 'fin', 'agent', 'inj', 'rel', 'grow', 'story', 'log']) await visit('profile/' + k, () => { TCUI.st.wcpt = k; TCUI.setTab('profile'); });
  return out; }
'''
SETUP = open(os.environ['SETUP']).read() if os.environ.get('SETUP') else '() => 0'
W = int(os.environ.get('W', '390'))
async def main():
  async with async_playwright() as p:
    ctx = await p.chromium.launch_persistent_context(os.environ.get('PROF', '/tmp/rtlprof'), viewport={'width': W, 'height': 900}, is_mobile=W < 500, has_touch=W < 500)
    pg = ctx.pages[0] if ctx.pages else await ctx.new_page(); errs = []; pg.on('pageerror', lambda e: errs.append(str(e)))
    await pg.goto(os.environ.get('URL', 'http://localhost:8765/index.html')); await pg.wait_for_timeout(3000)
    await pg.evaluate("()=>TCUI.go('game','career')"); await pg.wait_for_timeout(1500)
    await pg.evaluate(SETUP)
    if os.environ.get('ZOOM'): await pg.evaluate(f"()=>{{document.documentElement.style.zoom='{os.environ['ZOOM']}'}}")
    # turn aud2 into a per-target function
    js = AUD
    await pg.evaluate(js)
    tabs = ['career', 'txc', 'club', 'mfind', 'cards', 'news', 'sched', 'wsim', 'table', 'hist', 'rank', 'txm', 'db', 'ach', 'records', 'attrs', 'value', 'trophies', 'dc', 'mx', 'stats', 'guide']
    T = [(t, f"()=>TCUI.setTab('{t}')") for t in tabs] + [('profile/' + k, f"()=>{{TCUI.st.wcpt='{k}';TCUI.setTab('profile')}}") for k in ['pf', 'fin', 'agent', 'inj', 'rel', 'grow', 'story', 'log']]
    T += [('db/club-mine', "()=>TCUI.openClub(TCUI.S().car.club)"), ('db/club-other', "()=>TCUI.openClub(Object.keys(TCUI.S().w.clubs)[7])"),
      ('db/player', "()=>{TCUI.openClub(TCUI.S().car.club); const x=[...document.querySelectorAll('.cqdp .lnk')].find(e=>!/KYLE/.test(e.innerText)); x&&x.click()}"),
      ('db/nat', "()=>TCUI.openNat(TCUI.S().p.nat||'KOR')"), ('bell', "()=>{TCUI.setTab('career'); const b=document.querySelector('.bell,[aria-label*=알림]'); b&&b.click()}"),
      ('settings', "()=>TCUI.go('settings')")]
    T = [x for x in T if not os.environ.get('ONLY') or x[0] in os.environ['ONLY'].split(',')]
    for name, go in T:
      try:
        r = await asyncio.wait_for(pg.evaluate(f"async()=>{{const o={{}}; const out=o; await window.__visit_wrap('{name}', {go}); return window.__out}}".replace('window.__visit_wrap', '(async(n,g)=>{window.__out={}; await window.__visit(n,g)})')), 200)
      except Exception as e:
        print('##', name, 'ERR', str(e)[:100]); continue
      for k, v in (r or {}).items():
        print('##', k)
        if isinstance(v, str): print('  ', v); continue
        for a, b in v: print('   ', a, '|', b)
    print('errs', errs[:3]); await ctx.close()
asyncio.run(main())
