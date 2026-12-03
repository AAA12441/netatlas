export type Level = 1 | 2 | 3 | 4;
export const LEVELS: Record<Level, string> = { 1: '入門', 2: '初級', 3: '中級', 4: '上級' };

export type CatId = 'basic' | 'device' | 'switching' | 'routing' | 'protocol' | 'wireless' | 'security' | 'physical' | 'cloud' | 'ops';
export type Exam = 'ccna' | 'fe';

export interface Quiz { q: string; choices: string[]; answer: number; why: string[] }

/** 用語 1 件。空の項目は詳細ページで自動的に非表示になります */
export interface Term {
  id: string;
  ja: string;
  en: string;
  /** 略称の正式名称 */
  full?: string;
  yomi: string;
  cat: CatId;
  level: Level;
  /** 一言でわかる説明 */
  one: string;
  /** 初心者向け (専門用語を使わない) */
  easy: string;
  /** 技術者向け */
  tech: string;
  analogy?: string;
  /** OSI 参照モデル上の位置。例: [2] / [3,4] */
  layers?: number[];
  ports?: string[];
  uses?: string[];
  pros?: string[];
  cons?: string[];
  config?: { title: string; code: string; note?: string };
  faults?: string[];
  pitfalls?: string[];
  related?: string[];
  /** 検索用の別表記 */
  aliases?: string[];
  exam?: Exam[];
  /** "RFC 2131" 形式は自動でリンクになります */
  refs?: string[];
  diagram?: string;
  sim?: string;
  quiz?: Quiz;
}

export interface Category { id: CatId; name: string; desc: string }
