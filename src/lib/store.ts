// 学習データと設定を LocalStorage に保存する小さなストア。サーバーには何も送信しません。
import { useSyncExternalStore } from 'react';
import { type Card, type Grade, dayKey, dayNumber, review } from './srs';

export interface DayLog { sec: number; reviews: number; quiz: number }
export interface State {
  version: 1;
  theme: 'system' | 'light' | 'dark';
  reduceMotion: boolean;
  mode: 'easy' | 'tech';
  bookmarks: string[];
  notes: Record<string, string>;
  viewed: Record<string, number>;
  recent: string[];
  searches: string[];
  cards: Record<string, Card>;
  days: Record<string, DayLog>;
  quiz: Record<string, { c: number; t: number }>;
  wrong: string[];
}

const KEY = 'netatlas.v1';
const initial = (): State => ({
  version: 1, theme: 'system', reduceMotion: false, mode: 'easy', bookmarks: [], notes: {}, viewed: {},
  recent: [], searches: [], cards: {}, days: {}, quiz: {}, wrong: [],
});

function load(): State {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return { ...initial(), ...JSON.parse(raw) };
  } catch { /* 保存データが壊れている場合は初期状態で起動 */ }
  return initial();
}

let state: State = typeof localStorage === 'undefined' ? initial() : load();
const listeners = new Set<() => void>();

export function setState(patch: Partial<State> | ((s: State) => Partial<State>)) {
  state = { ...state, ...(typeof patch === 'function' ? patch(state) : patch) };
  try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* 容量超過時は保存をあきらめる */ }
  listeners.forEach((l) => l());
}
export const getState = () => state;
export function useStore(): State {
  return useSyncExternalStore((l) => { listeners.add(l); return () => listeners.delete(l); }, () => state);
}

const day = (s: State): DayLog => s.days[dayKey()] ?? { sec: 0, reviews: 0, quiz: 0 };
const bump = (s: State, p: Partial<DayLog>) => {
  const d = day(s);
  return { ...s.days, [dayKey()]: { sec: d.sec + (p.sec ?? 0), reviews: d.reviews + (p.reviews ?? 0), quiz: d.quiz + (p.quiz ?? 0) } };
};

export const actions = {
  view(id: string) {
    setState((s) => ({ viewed: { ...s.viewed, [id]: Date.now() }, recent: [id, ...s.recent.filter((x) => x !== id)].slice(0, 12) }));
  },
  toggleBookmark(id: string) {
    setState((s) => ({ bookmarks: s.bookmarks.includes(id) ? s.bookmarks.filter((x) => x !== id) : [id, ...s.bookmarks] }));
  },
  note(id: string, text: string) {
    setState((s) => { const notes = { ...s.notes }; if (text.trim()) notes[id] = text; else delete notes[id]; return { notes }; });
  },
  search(q: string) {
    const t = q.trim();
    if (t.length >= 2) setState((s) => ({ searches: [t, ...s.searches.filter((x) => x !== t)].slice(0, 8) }));
  },
  clearSearches() { setState({ searches: [] }); },
  grade(id: string, g: Grade) {
    setState((s) => ({ cards: { ...s.cards, [id]: review(s.cards[id], g, dayNumber()) }, days: bump(s, { reviews: 1 }) }));
  },
  quiz(qid: string, cat: string, correct: boolean) {
    setState((s) => {
      const q = s.quiz[cat] ?? { c: 0, t: 0 };
      const wrong = correct ? s.wrong.filter((x) => x !== qid) : [...new Set([...s.wrong, qid])];
      return { quiz: { ...s.quiz, [cat]: { c: q.c + (correct ? 1 : 0), t: q.t + 1 } }, wrong, days: bump(s, { quiz: 1 }) };
    });
  },
  tick(sec: number) { setState((s) => ({ days: bump(s, { sec }) })); },
  exportJson: () => JSON.stringify({ app: 'NetAtlas', exportedAt: new Date().toISOString(), data: state }, null, 2),
  importJson(text: string): string | null {
    try {
      const j = JSON.parse(text);
      const d = j?.data;
      if (j?.app !== 'NetAtlas' || !d || d.version !== 1 || typeof d.cards !== 'object' || !Array.isArray(d.bookmarks)) return 'NetAtlas のエクスポートファイルではありません。';
      setState({ ...initial(), ...d });
      return null;
    } catch { return 'JSON として読み込めませんでした。ファイルが壊れていないか確認してください。'; }
  },
  reset() { setState(initial()); },
};

/** 今日まで連続して学習した日数 (今日まだなら昨日までの連続を表示) */
export function streak(s: State): number {
  const active = (d: Date) => { const l = s.days[dayKey(d)]; return !!l && (l.reviews > 0 || l.quiz > 0 || l.sec >= 60); };
  const d = new Date();
  if (!active(d)) d.setDate(d.getDate() - 1);
  let n = 0;
  while (active(d)) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
