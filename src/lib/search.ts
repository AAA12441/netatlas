// 外部ライブラリなしの検索。表記揺れ (全角/半角、カタカナ/ひらがな、長音、記号) を正規化し、
// 完全一致 > 前方一致 > 部分一致 > 説明文一致 > あいまい一致 の順に並べます。
import type { Term } from '../data/types';

export const norm = (s: string) =>
  s.normalize('NFKC').toLowerCase()
    .replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60))
    .replace(/[\s\-_・./ー+]/g, '');

const bigrams = (s: string) => { const o = new Set<string>(); for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; };
export function dice(a: string, b: string): number {
  if (a.length < 2 || b.length < 2) return 0;
  const A = bigrams(a), B = bigrams(b);
  let hit = 0;
  A.forEach((x) => { if (B.has(x)) hit++; });
  return hit / Math.min(A.size, B.size); // 短い方の 2-gram がどれだけ含まれるか
}

interface Entry { names: string[]; text: string }
const cache = new WeakMap<Term, Entry>();
const entry = (t: Term): Entry => {
  let e = cache.get(t);
  if (!e) {
    e = { names: [t.ja, t.en, t.full ?? '', t.yomi, t.id, ...(t.aliases ?? [])].filter(Boolean).map(norm), text: norm(t.one) };
    cache.set(t, e);
  }
  return e;
};

export function scoreTerm(t: Term, q: string): number {
  const e = entry(t);
  let best = 0;
  for (const n of e.names) {
    if (n === q) return 100;
    if (n.startsWith(q)) best = Math.max(best, 80);
    else if (n.includes(q)) best = Math.max(best, 60);
  }
  if (best) return best;
  if (q.length >= 2 && e.text.includes(q)) return 30;
  if (q.length >= 3) {
    const d = Math.max(...e.names.map((n) => dice(n, q)));
    if (d >= 0.6) return 10 + d * 15;
  }
  return 0;
}

export function searchTerms(terms: Term[], query: string): Term[] {
  const q = norm(query);
  if (!q) return terms;
  return terms
    .map((t) => ({ t, s: scoreTerm(t, q) }))
    .filter((x) => x.s > 0)
    .sort((a, b) => b.s - a.s || a.t.level - b.t.level || a.t.ja.localeCompare(b.t.ja, 'ja'))
    .map((x) => x.t);
}
