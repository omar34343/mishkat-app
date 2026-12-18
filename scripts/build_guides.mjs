// Copy and validate the Hajj/Umrah and prayer guides from the Mishkat Al-Huda site.
// Usage: node scripts/build_guides.mjs /path/to/-mishkat-alhuda
// Output: src/data/guides.json -> { hajj: Section[], salah: Section[] }
//   Section = { id, title, intro, table?: { head, rows }, steps?: [{ t, d, say? }], lists?: [{ t, items }], notes? }
import { writeFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const site = resolve(process.argv[2] ?? '../-mishkat-alhuda');
const load = async (file, name) => (await import(pathToFileURL(join(site, 'js', 'data', file)).href))[name];

const str = (v, where) => {
  if (typeof v !== 'string' || !v.trim()) throw new Error(`missing text at ${where}`);
  return v.trim();
};
function clean(sections, kind) {
  return sections.map((s, i) => {
    const w = `${kind}[${i}]`;
    const out = { id: str(s.id, w), title: str(s.title, w), intro: str(s.intro, w) };
    if (s.table) out.table = { head: s.table.head.map((h) => str(h, w)), rows: s.table.rows.map((r) => r.map((c) => str(c, w))) };
    if (s.steps) out.steps = s.steps.map((st, k) => ({ t: str(st.t, `${w}.steps[${k}]`), d: str(st.d, `${w}.steps[${k}]`), ...(st.say ? { say: str(st.say, w) } : {}) }));
    if (s.lists) out.lists = s.lists.map((l) => ({ t: str(l.t, w), items: l.items.map((x) => str(x, w)) }));
    if (s.notes) out.notes = str(s.notes, w);
    return out;
  });
}

const guides = { hajj: clean(await load('hajj.js', 'HAJJ'), 'hajj'), salah: clean(await load('salah.js', 'SALAH'), 'salah') };
const dst = resolve(import.meta.dirname, '..', 'src', 'data', 'guides.json');
writeFileSync(dst, JSON.stringify(guides));
console.log(`hajj: ${guides.hajj.length} sections, salah: ${guides.salah.length} sections -> ${dst}`);
