# 이적 CSV(Transfermarkt·Wikipedia, 2025/26 겨울·2026 여름) → 사건 목록 JSON
import csv, json, sys, re, datetime
src = sys.argv[1]
rows = list(csv.DictReader(open(src, encoding='utf-8-sig')))
W = {'winter_2025_26': 0, 'summer_2026': 1}
TY = {'Transfer': 't', 'Free / Released': 'f', 'Loan': 'l', 'Loan Return': 'r', 'Promotion': 'p', 'Retired': 'x'}
def dnum(s):
    s = (s or '').strip()
    for fmt in ('%d/%m/%Y', '%d %B %Y', '%B %d, %Y', '%Y-%m-%d', '%d %b %Y'):
        try: return datetime.datetime.strptime(s, fmt).toordinal()
        except Exception: pass
    return 0
out = []
for r in rows:
    nm = (r['player'] or '').strip()
    if not nm: continue
    ty = TY.get(r['transfer_type'], 't'); dr = r['direction']
    if dr == 'In': fr, to = r['moving_from'], r['club']
    elif dr == 'Out': fr, to = r['club'], r['moving_to']
    else: fr, to = r['moving_from'], r['moving_to']
    if ty == 'x': to = '#RETIRED'
    fd = (r['fee_or_details'] or '').lower()
    if ty == 't' and ('loan' in fd and 'end of loan' not in fd): ty = 'l'
    if 'end of loan' in fd and ty != 'r': ty = 'r'
    age = int(r['age']) if (r['age'] or '').isdigit() else None
    d = dnum(r['date']) or (dnum(r['end_date']) if ty == 'r' else 0)
    out.append([nm, age, r['position'], r['nation'].split(',')[0].strip(), r['market_value'], W.get(r['window'], 0), d, ty, (fr or '').strip(), (to or '').strip(), r['country_league'], r['source'][0], dnum(r['end_date']), {'In': 'i', 'Out': 'o'}.get(dr, 'b')])
json.dump(out, open('events.json', 'w'), ensure_ascii=False)
print(len(out))
