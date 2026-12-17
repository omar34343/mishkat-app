"""Build assets/db/quran.db from the Mishkat Al-Huda site data.

Usage:
    python3 scripts/build_quran_db.py /path/to/-mishkat-alhuda

Tables
    surah (n, name_ar, name_en, meaning_en, type, ayahs, page, juz)
    ayah  (surah, ayah, uthmani, plain, page, juz)   -- plain = no diacritics, for search
    tafsir(surah, ayah, muyassar)

The database is read-only inside the app. Nothing personal is ever written to it.
"""
import json
import os
import re
import sqlite3
import sys

src = sys.argv[1] if len(sys.argv) > 1 else '../-mishkat-alhuda'
Q = os.path.join(src, 'data', 'quran')
out_dir = os.path.join(os.path.dirname(__file__), '..', 'assets', 'db')
os.makedirs(out_dir, exist_ok=True)
out = os.path.join(out_dir, 'quran.db')
if os.path.exists(out):
    os.remove(out)

load = lambda name: json.load(open(os.path.join(Q, name), encoding='utf-8'))
meta = load('meta.json')
uthmani = load('uthmani.json')
simple = load('simple.json')
pagejuz = load('pagejuz.json')
muyassar = load('tafsir-muyassar.json')

# Remove Arabic diacritics, Quranic marks and tatweel; unify alef/yaa/taa forms -> easier search
DIAC = re.compile('[\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED\u0640]')
def plain(s: str) -> str:
    s = DIAC.sub('', s)
    s = re.sub('[\u0622\u0623\u0625\u0671]', '\u0627', s)   # آ أ إ ٱ -> ا
    s = s.replace('\u0649', '\u064A').replace('\u0629', '\u0647')  # ى -> ي , ة -> ه
    return re.sub(r'\s+', ' ', s).strip()

db = sqlite3.connect(out)
c = db.cursor()
c.executescript('''
PRAGMA journal_mode = DELETE;
CREATE TABLE surah (n INTEGER PRIMARY KEY, name_ar TEXT, name_en TEXT, meaning_en TEXT,
                    type TEXT, ayahs INTEGER, page INTEGER, juz INTEGER);
CREATE TABLE ayah  (surah INTEGER, ayah INTEGER, uthmani TEXT, plain TEXT, page INTEGER, juz INTEGER,
                    PRIMARY KEY (surah, ayah));
CREATE TABLE tafsir (surah INTEGER, ayah INTEGER, muyassar TEXT, PRIMARY KEY (surah, ayah));
CREATE INDEX ayah_page ON ayah(page);
CREATE INDEX ayah_juz  ON ayah(juz);
''')

assert len(meta['surahs']) == len(uthmani) == len(simple) == len(pagejuz) == len(muyassar) == 114
total = 0
for i, s in enumerate(meta['surahs']):
    n = s['n']
    c.execute('INSERT INTO surah VALUES (?,?,?,?,?,?,?,?)',
              (n, s['ar'], s['en'], s['tr'], s['type'], s['ayahs'], s['page'], s['juz']))
    assert len(uthmani[i]) == s['ayahs'] == len(pagejuz[i]) == len(muyassar[i]), n
    for a, text in enumerate(uthmani[i], start=1):
        page, juz = pagejuz[i][a - 1]
        c.execute('INSERT INTO ayah VALUES (?,?,?,?,?,?)', (n, a, text, plain(simple[i][a - 1]), page, juz))
        c.execute('INSERT INTO tafsir VALUES (?,?,?)', (n, a, muyassar[i][a - 1]))
        total += 1

db.commit()
c.execute('VACUUM')
db.close()
print(f'quran.db: 114 surahs, {total} ayahs, {os.path.getsize(out) / 1e6:.1f} MB')
