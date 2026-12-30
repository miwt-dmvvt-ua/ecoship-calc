import json, hashlib, re, datetime, urllib.request
P = 'data/source-status.json'
d = json.load(open(P, encoding='utf-8'))
today = datetime.date.today().isoformat()
for s in d['sources']:
    try:
        req = urllib.request.Request(s['url'], headers={'User-Agent': 'Mozilla/5.0'})
        html = urllib.request.urlopen(req, timeout=30).read().decode('utf-8', 'ignore')
        text = re.sub(r'(?s)<(script|style).*?</\1>|<[^>]+>|\s+', ' ', html)
        h = hashlib.sha256(text.encode()).hexdigest()
        if s.get('hash') and s['hash'] != h:
            s['changed'] = today
        s.update(hash=h, ok=True, checked=today)
    except Exception:
        s.update(ok=False, checked=today)
json.dump(d, open(P, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
