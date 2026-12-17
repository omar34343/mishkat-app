"""Add the Madinah Mushaf page layout (604 pages x 15 lines) to assets/db/quran.db.

Usage:
    python3 scripts/build_mushaf.py /path/to/quran-qcf4/package      (run AFTER build_quran_db.py)

Where the data comes from, and what is (and is NOT) used:
  - Line layout (which words sit on which line of which page): the `pages/*.json` files of the
    npm package `quran-qcf4` (JSON data under the MIT license, (c) 2026 Mohamad Hajj Rabee).
    Get it with:  npm pack quran-qcf4@1.1.0 && tar xzf quran-qcf4-1.1.0.tgz
  - The QCF4 FONT FILES in that package are NOT used and NOT shipped: their notice forbids
    redistribution or modification without permission from the rights holders.
  - Word text: the Uthmani text already in quran.db, written with the KFGQPC Uthmanic Script
    Hafs font (King Fahd Complex) that the app ships.

Each line's natural width is measured with HarfBuzz and the same font, so the app can size
every line to fill the page width without overflowing.

Tables
  mushaf_line (page, line, kind, surah, units, centered)   kind: header | basmala | text
  mushaf_word (page, line, idx, surah, ayah, text, is_end)
"""
import json
import os
import re
import sqlite3
import sys

import uharfbuzz as hb

QCF = sys.argv[1] if len(sys.argv) > 1 else '/tmp/qcf/package'
ROOT = os.path.join(os.path.dirname(__file__), '..')
DB = os.path.join(ROOT, 'assets', 'db', 'quran.db')
FONT = os.path.join(ROOT, 'assets', 'fonts', 'KFGQPC-Hafs.otf')

MARKS = '\u0610-\u061A\u064B-\u065F\u0670\u06D6-\u06ED'
DIGITS = '٠١٢٣٤٥٦٧٨٩'
SAJDA = '#1969'  # the page data's code for the sajda sign, which our text already carries (۩)


def uthmani_words(text: str) -> list[str]:
    """Split a verse into words (build_quran_db.py already joined «هُدࣰ ى» into one word)."""
    return text.split(' ')


def skeleton(s: str) -> str:
    """Letters only, ignoring spelling differences between Uthmani and simple script."""
    s = re.sub(f'[{MARKS}\u08F0-\u08F2\u0640\\s۞۩]', '', s)
    s = re.sub('[ٱأإآءؤئاوىي]', '', s)
    return s.replace('ة', 'ه')


def align(qcf_words: list[str], uth: list[str]) -> list[str | None]:
    """Map each page word of a verse to an Uthmani word. Where the page data splits one written
    word in two (e.g. «لَّوۡمَا» = «لَّوْ» + «مَا»), the first part gets the word, the second None."""
    if len(qcf_words) == len(uth):
        return list(uth)
    res: list[str | None] = []
    i = 0
    for u in uth:
        target = skeleton(u)
        acc = ''
        first = True
        while i < len(qcf_words):
            acc += skeleton(qcf_words[i])
            res.append(u if first else None)
            first = False
            i += 1
            if acc == target or len(acc) >= len(target):
                break
    if len(res) != len(qcf_words) or any(r is None for r in res[:1]):
        raise ValueError(f'cannot align {qcf_words} with {uth}')
    return res


blob = hb.Blob.from_file_path(FONT)
face = hb.Face(blob)
font = hb.Font(face)
UPM = face.upem
_cache: dict[str, int] = {}


def width(text: str) -> int:
    if text not in _cache:
        buf = hb.Buffer()
        buf.add_str(text)
        buf.guess_segment_properties()
        hb.shape(font, buf, {})
        _cache[text] = sum(p.x_advance for p in buf.glyph_positions)
    return _cache[text]


def marker(n: int) -> str:
    return '﴿' + ''.join(DIGITS[int(d)] for d in str(n)) + '﴾'


db = sqlite3.connect(DB)
c = db.cursor()
c.executescript('''
DROP TABLE IF EXISTS mushaf_line;
DROP TABLE IF EXISTS mushaf_word;
CREATE TABLE mushaf_line (page INTEGER, line INTEGER, kind TEXT, surah INTEGER, units INTEGER, centered INTEGER,
                          PRIMARY KEY (page, line));
CREATE TABLE mushaf_word (page INTEGER, line INTEGER, idx INTEGER, surah INTEGER, ayah INTEGER, text TEXT, is_end INTEGER,
                          PRIMARY KEY (page, line, idx));
CREATE INDEX mushaf_word_ayah ON mushaf_word(surah, ayah);
''')
uth = {(s, a): uthmani_words(t) for s, a, t in c.execute('SELECT surah, ayah, uthmani FROM ayah')}

# 1) collect each verse's page words in order, to align them with the Uthmani words
pages = [json.load(open(os.path.join(QCF, 'pages', f'{p:03d}.json'), encoding='utf-8')) for p in range(1, 605)]
per_verse: dict[str, list[str]] = {}
for pg in pages:
    for ln in pg['lines']:
        for w in ln['words']:
            if w['type'] == 'word' and w['text'] != SAJDA:
                per_verse.setdefault(w['verse_key'], []).append(w['text'])
mapping: dict[str, list[str | None]] = {}
for key, qw in per_verse.items():
    s, a = map(int, key.split(':'))
    mapping[key] = align(qw, uth[(s, a)])

# 2) write lines and words
space = width(' ')
cursor: dict[str, int] = {}
widest = 0
for pg in pages:
    p = pg['page']
    for ln in pg['lines']:
        n = ln['line']
        first = ln['words'][0]
        if first['type'] == 'surah_header':
            c.execute('INSERT INTO mushaf_line VALUES (?,?,?,?,?,?)', (p, n, 'header', first['sura'], 0, 1))
            continue
        if first['type'] == 'bismillah':
            c.execute('INSERT INTO mushaf_line VALUES (?,?,?,?,?,?)', (p, n, 'basmala', first['sura'], width('بِسۡمِ ٱللَّهِ ٱلرَّحۡمَٰنِ ٱلرَّحِيمِ'), 1))
            continue
        idx = 0
        units = 0
        surah = None
        for w in ln['words']:
            if w['type'] in ('quarter',) or w['text'] == SAJDA:
                continue  # ۞ and ۩ are already part of the Uthmani words
            s, a = map(int, w['verse_key'].split(':'))
            surah = s
            if w['type'] == 'end':
                text, is_end = marker(a), 1
            else:
                k = cursor.get(w['verse_key'], 0)
                cursor[w['verse_key']] = k + 1
                text = mapping[w['verse_key']][k]
                if text is None:
                    continue  # second half of a word the page data split in two
                is_end = 0
            c.execute('INSERT INTO mushaf_word VALUES (?,?,?,?,?,?,?)', (p, n, idx, s, a, text, is_end))
            units += width(text) + (space if idx else 0)
            idx += 1
        widest = max(widest, units)
        c.execute('INSERT INTO mushaf_line VALUES (?,?,?,?,?,?)', (p, n, 'text', surah, units, 1 if p <= 2 else 0))

# 3) every Uthmani word must have been placed exactly once
for (s, a), ws in uth.items():
    placed = c.execute('SELECT COUNT(*) FROM mushaf_word WHERE surah=? AND ayah=? AND is_end=0', (s, a)).fetchone()[0]
    assert placed == len(ws), (s, a, placed, len(ws))

c.execute('CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value TEXT)')
c.execute("INSERT OR REPLACE INTO meta VALUES ('mushaf_upm', ?), ('mushaf_widest', ?)", (UPM, widest))
db.commit()
c.execute('VACUUM')
db.close()
lines = sum(len(pg['lines']) for pg in pages)
print(f'mushaf: 604 pages, {lines} lines, widest line {widest} units (upm {UPM}); db {os.path.getsize(DB) / 1e6:.1f} MB')
