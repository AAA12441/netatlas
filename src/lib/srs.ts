// 間隔反復: SuperMemo 2 (SM-2) を 4 段階評価に簡略化した方式。
// 根拠: 思い出せた項目ほど次回までの間隔を「易しさ係数 (ease)」倍に伸ばし、
// 忘れた項目は翌日からやり直す。Anki 旧スケジューラと同系統で、長年の利用実績があります。
// FSRS は既定パラメータの正確な移植と検証が必要なため、今後の拡張候補としています。

export interface Card { ease: number; interval: number; reps: number; lapses: number; due: number }
export type Grade = 0 | 1 | 2 | 3; // 0:忘れた 1:難しい 2:できた 3:簡単

export const dayNumber = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

export function review(card: Card | undefined, grade: Grade, today: number): Card {
  const c = card ?? { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: today };
  let { ease, interval, reps, lapses } = c;
  if (grade === 0) {
    ease = Math.max(1.3, ease - 0.2); interval = 1; reps = 0; lapses += 1;
  } else {
    if (reps === 0) interval = grade === 3 ? 4 : 1;
    else if (reps === 1) interval = grade === 1 ? 2 : grade === 2 ? 3 : 6;
    else interval = Math.max(interval + 1, Math.round(interval * (grade === 1 ? 1.2 : grade === 2 ? ease : ease * 1.3)));
    ease = Math.max(1.3, ease + (grade === 1 ? -0.15 : grade === 3 ? 0.15 : 0));
    reps += 1;
  }
  return { ease: Math.round(ease * 100) / 100, interval, reps, lapses, due: today + interval };
}

export const isDue = (c: Card, today: number) => c.due <= today;
/** 理解度 0-100。復習間隔が 21 日に達したら定着とみなす */
export const mastery = (c?: Card) => (!c || c.reps === 0 ? 0 : Math.min(100, Math.round((Math.log(c.interval + 1) / Math.log(22)) * 100)));
