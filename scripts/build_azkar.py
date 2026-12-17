"""Copy and validate the Hisn al-Muslim adhkar from the Mishkat Al-Huda site.
Usage: python3 scripts/build_azkar.py /path/to/-mishkat-alhuda
Output: src/data/azkar.json  ->  [{ cat, items: [{ t: text, c: count, d: virtue, r: reference }] }]"""
import json, os, sys
src = sys.argv[1] if len(sys.argv) > 1 else '../-mishkat-alhuda'
data = json.load(open(os.path.join(src, 'data', 'azkar.json'), encoding='utf-8'))
out = []
for g in data:
    items = []
    for it in g['items']:
        assert isinstance(it['t'], str) and it['t'].strip(), g['cat']
        c = int(it.get('c') or 1)
        assert 1 <= c <= 1000, (g['cat'], c)
        items.append({'t': it['t'].strip(), 'c': c, 'd': (it.get('d') or '').strip(), 'r': (it.get('r') or '').strip()})
    out.append({'cat': g['cat'].strip(), 'items': items})
dst = os.path.join(os.path.dirname(__file__), '..', 'src', 'data', 'azkar.json')
json.dump(out, open(dst, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(out), 'sections,', sum(len(g['items']) for g in out), 'adhkar ->', dst)
