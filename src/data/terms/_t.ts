import type { CatId, Level, Term } from '../types';

type Extra = Omit<Term, 'id' | 'ja' | 'en' | 'yomi' | 'cat' | 'level' | 'one' | 'easy' | 'tech'>;

/** 用語を 1 行で定義するためのヘルパー。追加項目は最後の引数に書きます */
export const mk = (cat: CatId) =>
  (id: string, ja: string, en: string, yomi: string, level: Level, one: string, easy: string, tech: string, extra: Extra = {}): Term =>
    ({ id, ja, en, yomi, cat, level, one, easy, tech, ...extra });
