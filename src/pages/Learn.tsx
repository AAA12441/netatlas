import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { CATEGORIES, CAT_NAME, TERMS, TERM_MAP, termsOf } from '../data';
import { QUESTIONS, type Question } from '../data/questions';
import { ROADMAP } from '../data/roadmap';
import type { CatId } from '../data/types';
import { NAV } from '../nav';
import { norm } from '../lib/search';
import { dayKey, dayNumber, isDue, mastery, review, type Grade } from '../lib/srs';
import { actions, setState, streak, useStore, type State } from '../lib/store';
import { Diagram } from '../components/Diagrams';
import { Ui } from '../components/Icons';
import { Code, Empty, PageHead, Section, Tabs, TermRow } from '../components/ui';
import { QuizBox } from './Terms';

const shuffle = <T,>(a: T[]): T[] => { const r = [...a]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
const avgMastery = (s: State, ids: string[]) => (ids.length ? Math.round(ids.reduce((a, id) => a + mastery(s.cards[id]), 0) / ids.length) : 0);

// ---------- 学習ロードマップ ----------
export function Roadmap() {
  const s = useStore();
  return (
    <div className="page">
      <PageHead title="学習ロードマップ" lead="前のステップが次のステップの土台になる順番に並べています。上から順に進めてください。" />
      <ol className="roadmap">
        {ROADMAP.map((st, i) => {
          const seen = st.terms.filter((id) => s.viewed[id]).length, pct = Math.round((seen / st.terms.length) * 100), m = avgMastery(s, st.terms);
          const rest = st.terms.filter((id) => !s.viewed[id]);
          return (
            <li key={st.title} className={pct === 100 ? 'done' : ''}>
              <span className="road-n" aria-hidden="true">{i + 1}</span>
              <div className="road-body">
                <h2>{st.title}</h2>
                <p>{st.goal}</p>
                <div className="meter" role="img" aria-label={`進捗 ${pct}%`}><span style={{ width: `${pct}%` }} /></div>
                <p className="stat-line"><span>閲覧 <b>{seen}</b> / {st.terms.length} 語 ({pct}%)</span><span>定着度 <b>{m}</b>%</span></p>
                <div className="chips">{st.terms.map((id) => <Link key={id} to={`/terms/${id}`} className={s.viewed[id] ? 'chip seen' : 'chip'}>{TERM_MAP[id].ja}{s.viewed[id] && <span className="sr"> (閲覧済み)</span>}</Link>)}</div>
                {rest.length > 0 && <p className="fig-note">未学習: {rest.map((id) => TERM_MAP[id].ja).join('、')}</p>}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}

// ---------- 復習 (フラッシュカード) ----------
const GRADES: [Grade, string][] = [[0, '忘れた'], [1, '難しい'], [2, 'できた'], [3, '簡単']];

function Flashcards() {
  const s = useStore();
  const [queue, setQueue] = useState<string[]>(() => shuffle(Object.entries(s.cards).filter(([id, c]) => TERM_MAP[id] && isDue(c, dayNumber())).map(([id]) => id)));
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  const fresh = useMemo(() => ROADMAP.flatMap((st) => st.terms).filter((id, i, a) => a.indexOf(id) === i && !s.cards[id]).slice(0, 5), [s.cards]);
  const id = queue[0];
  const t = id ? TERM_MAP[id] : null;
  const grade = (g: Grade) => { actions.grade(id, g); setCount((c) => c + 1); setOpen(false); setQueue((q) => (g === 0 ? [...q.slice(1), id] : q.slice(1))); };
  const addNew = () => { setState((st) => ({ cards: { ...st.cards, ...Object.fromEntries(fresh.map((x) => [x, { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: dayNumber() }])) } })); setQueue(shuffle(fresh)); };

  if (!t) return (
    <div className="panel">
      {count > 0 ? <p className="result ok"><b>今日の復習は完了</b>{count} 回答えました。次の復習日は、思い出しやすさに応じて自動で決まります。</p> : <p>今日復習する用語はありません。</p>}
      {fresh.length > 0
        ? <><p>ロードマップの順に、新しい用語を {fresh.length} 語追加できます: {fresh.map((x) => TERM_MAP[x].ja).join('、')}</p><button type="button" className="btn primary" onClick={addNew}>新しい用語を {fresh.length} 語学ぶ</button></>
        : <p>すべての用語が復習リストに登録されています。</p>}
    </div>
  );
  return (
    <div className="flash">
      <p className="count">残り {queue.length} 語</p>
      <div className="flash-card">
        <p className="flash-cat">{CAT_NAME[t.cat]}</p>
        <h2>{t.ja}</h2>
        {!open ? (
          <><p className="flash-hint">意味を自分の言葉で思い出してから、答えを表示してください。思い出そうとすること自体が記憶を強くします。</p><button type="button" className="btn primary" onClick={() => setOpen(true)}>答えを表示</button></>
        ) : (
          <><p className="one">{t.one}</p><p>{t.easy}</p><Link to={`/terms/${t.id}`}>解説ページを開く</Link></>
        )}
      </div>
      {open && (
        <div className="grades" role="group" aria-label="どのくらい思い出せたか">
          {GRADES.map(([g, name]) => { const n = review(s.cards[id], g, dayNumber()); return <button key={g} type="button" className={`btn g${g}`} onClick={() => grade(g)}><b>{name}</b><small>{g === 0 ? 'このあと再出題' : `${n.interval} 日後`}</small></button>; })}
        </div>
      )}
    </div>
  );
}

// ---------- 確認テスト ----------
type Item = { id: string; cat: CatId; kind: string; q: Question | { type: 'term'; termId: string } };

function buildQuiz(s: State, n = 8): Item[] {
  const all: Item[] = [
    ...QUESTIONS.map((q) => ({ id: q.id, cat: q.cat, kind: q.kind, q })),
    ...TERMS.filter((t) => t.quiz).map((t) => ({ id: `term:${t.id}`, cat: t.cat, kind: '用語の理解', q: { type: 'term' as const, termId: t.id } })),
  ];
  const wrong = shuffle(all.filter((x) => s.wrong.includes(x.id))).slice(0, 3); // 間違えた問題を優先して再出題
  const rest = shuffle(all.filter((x) => !wrong.includes(x)));
  // インターリービング: 同じ分野が続かないように並べる
  const picked = [...wrong, ...rest].slice(0, n), out: Item[] = [];
  while (picked.length) { const i = picked.findIndex((x) => x.cat !== out[out.length - 1]?.cat); out.push(...picked.splice(i === -1 ? 0 : i, 1)); }
  return out;
}

function QuestionView({ item, onDone }: { item: Item; onDone: (ok: boolean) => void }) {
  const q = item.q;
  const [val, setVal] = useState('');
  const [judged, setJudged] = useState<boolean | null>(null);
  const [sel, setSel] = useState<Record<string, string>>({});
  const rights = useRef(q.type === 'match' ? shuffle(q.pairs.map((p) => p[1])) : []);
  const finish = (ok: boolean) => { setJudged(ok); onDone(ok); };

  if (q.type === 'term') return <QuizBox quiz={TERM_MAP[q.termId].quiz!} onAnswer={onDone} />;
  if (q.type === 'choice') return <>{q.diagram && <Diagram id={q.diagram} />}{q.code && <Code code={q.code} copy={false} />}<QuizBox quiz={q} onAnswer={onDone} /></>;
  if (q.type === 'input') return (
    <div className="quiz">
      <p className="quiz-q">{q.q}</p>
      <form className="answer" onSubmit={(e) => { e.preventDefault(); if (judged === null && val.trim()) finish(q.answers.some((a) => norm(a) === norm(val))); }}>
        <input value={val} onChange={(e) => setVal(e.target.value)} disabled={judged !== null} aria-label="解答" spellCheck={false} autoComplete="off" />
        <button type="submit" className="btn primary" disabled={judged !== null || !val.trim()}>答え合わせ</button>
      </form>
      {judged !== null && <p className={judged ? 'result ok' : 'result ng'}><b>{judged ? '正解' : `不正解 (正解: ${q.answers[0]})`}</b>{q.explain}</p>}
    </div>
  );
  if (q.type === 'match') {
    const full = q.pairs.every((p) => sel[p[0]]);
    return (
      <div className="quiz">
        <p className="quiz-q">{q.q}</p>
        <div className="match">
          {q.pairs.map(([l, r]) => (
            <label key={l} className={judged === null ? '' : sel[l] === r ? 'right' : 'wrong'}>
              <b>{l}</b>
              <select value={sel[l] ?? ''} disabled={judged !== null} onChange={(e) => setSel({ ...sel, [l]: e.target.value })}><option value="">選んでください</option>{rights.current.map((x) => <option key={x} value={x}>{x}</option>)}</select>
              {judged !== null && sel[l] !== r && <small>正解: {r}</small>}
            </label>
          ))}
        </div>
        {judged === null ? <button type="button" className="btn primary" disabled={!full} onClick={() => finish(q.pairs.every((p) => sel[p[0]] === p[1]))}>答え合わせ</button>
          : <p className={judged ? 'result ok' : 'result ng'}><b>{judged ? '全問正解' : '不正解あり'}</b>{q.explain}</p>}
      </div>
    );
  }
  return (
    <div className="quiz">
      <p className="quiz-q">{q.q}</p>
      <textarea rows={4} value={val} onChange={(e) => setVal(e.target.value)} disabled={judged !== null} aria-label="自分の言葉での説明" placeholder="何も見ずに書いてみましょう。" />
      {!sel.shown ? <button type="button" className="btn primary" disabled={!val.trim()} onClick={() => setSel({ shown: '1' })}>模範解答と比べる</button> : (
        <>
          <div className="model"><h3>模範解答</h3><p>{q.model}</p><h3>含めたいポイント</h3><ul className="list">{q.points.map((p) => <li key={p}>{p}</li>)}</ul></div>
          {judged === null ? <div className="btn-row"><button type="button" className="btn primary" onClick={() => finish(true)}>ポイントを押さえて書けた</button><button type="button" className="btn" onClick={() => finish(false)}>書けなかった</button></div>
            : <p className={judged ? 'result ok' : 'result ng'}><b>{judged ? '記録しました' : 'あとで再出題します'}</b>自己採点の結果を学習履歴に反映しました。</p>}
        </>
      )}
    </div>
  );
}

function QuizRun() {
  const s = useStore();
  const [items, setItems] = useState<Item[]>(() => buildQuiz(s));
  const [i, setI] = useState(0);
  const [results, setResults] = useState<boolean[]>([]);
  const answered = results.length > i;
  const done = (ok: boolean) => { actions.quiz(items[i].id, items[i].cat, ok); setResults((r) => [...r, ok]); };
  if (i >= items.length) {
    const score = results.filter(Boolean).length;
    const missed = items.filter((_, k) => !results[k]);
    return (
      <div className="panel">
        <p className="stat"><b>{score}</b> / {items.length} 問正解</p>
        {missed.length > 0 ? <p>間違えた {missed.length} 問 ({[...new Set(missed.map((m) => CAT_NAME[m.cat]))].join('、')}) は、次回のテストで優先して出題します。</p> : <p>全問正解です。</p>}
        <button type="button" className="btn primary" onClick={() => { setItems(buildQuiz(s)); setI(0); setResults([]); }}>もう一度挑戦する</button>
      </div>
    );
  }
  const it = items[i];
  return (
    <div>
      <p className="count">第 {i + 1} 問 / {items.length} 問<span className="tag plain">{it.kind}</span><span className="tag plain">{CAT_NAME[it.cat]}</span>{s.wrong.includes(it.id) && !answered && <span className="tag danger">前回まちがえた問題</span>}</p>
      <QuestionView key={it.id + i} item={it} onDone={done} />
      {answered && <button type="button" className="btn primary next" onClick={() => setI(i + 1)}>{i + 1 === items.length ? '結果を見る' : '次の問題へ'}</button>}
    </div>
  );
}

export function Study() {
  const [tab, setTab] = useState<'cards' | 'quiz'>('cards');
  return (
    <div className="page narrow">
      <PageHead title="復習とテスト" lead="忘れかけた頃に思い出す「間隔反復」と、分野を混ぜて出題する確認テストで、知識を定着させます。" />
      <Tabs label="学習の種類" value={tab} onChange={setTab} options={[['cards', '今日の復習'], ['quiz', '確認テスト']]} />
      {tab === 'cards' ? <Flashcards /> : <QuizRun key="quiz" />}
    </div>
  );
}

// ---------- ブックマーク ----------
export function Bookmarks() {
  const s = useStore();
  const marks = s.bookmarks.filter((id) => TERM_MAP[id]);
  const notes = Object.keys(s.notes).filter((id) => TERM_MAP[id]);
  return (
    <div className="page">
      <PageHead title="ブックマーク" lead="あとで見返したい用語と、メモを残した用語の一覧です。" />
      <Section title={`ブックマーク (${marks.length})`}>{marks.length ? <div className="rows">{marks.map((id) => <TermRow key={id} t={TERM_MAP[id]} />)}</div> : <Empty>用語ページの「ブックマーク」を押すと、ここに追加されます。</Empty>}</Section>
      <Section title={`メモ (${notes.length})`}>{notes.length ? <div className="rows">{notes.map((id) => <Link key={id} to={`/terms/${id}`} className="row"><span className="row-main"><span className="row-title">{TERM_MAP[id].ja}</span><span className="row-desc note-text">{s.notes[id]}</span></span></Link>)}</div> : <Empty>用語ページの「個人メモ」に書いた内容が、ここに表示されます。</Empty>}</Section>
    </div>
  );
}

// ---------- 学習履歴 ----------
export function History() {
  const s = useStore();
  const days = Array.from({ length: 14 }, (_, i) => { const d = new Date(); d.setDate(d.getDate() - (13 - i)); return { key: dayKey(d), label: `${d.getMonth() + 1}/${d.getDate()}`, log: s.days[dayKey(d)] }; });
  const maxMin = Math.max(10, ...days.map((d) => (d.log?.sec ?? 0) / 60));
  const totalSec = Object.values(s.days).reduce((a, d) => a + d.sec, 0), totalRev = Object.values(s.days).reduce((a, d) => a + d.reviews + d.quiz, 0);
  const weak = CATEGORIES.map((c) => ({ c, q: s.quiz[c.id] })).filter((x) => x.q && x.q.t >= 2).sort((a, b) => a.q.c / a.q.t - b.q.c / b.q.t)[0];
  const recent = s.recent.filter((id) => TERM_MAP[id]);
  return (
    <div className="page">
      <PageHead title="学習履歴" />
      <div className="stats">
        <div><b>{streak(s)}</b><span>連続学習日数</span></div>
        <div><b>{Math.floor(totalSec / 3600)}<small>時間</small> {Math.round((totalSec % 3600) / 60)}<small>分</small></b><span>学習時間の合計</span></div>
        <div><b>{TERMS.filter((t) => s.viewed[t.id]).length}</b><span>閲覧した用語</span></div>
        <div><b>{totalRev}</b><span>復習・テストの回答数</span></div>
      </div>
      <Section title="直近 14 日間の学習時間">
        <div className="daybars" role="img" aria-label={`直近 14 日間の学習時間。${days.map((d) => `${d.label} ${Math.round((d.log?.sec ?? 0) / 60)}分`).join('、')}`}>
          {days.map((d) => { const m = Math.round((d.log?.sec ?? 0) / 60); return <div key={d.key} className="daybar"><small>{m || ''}</small><span style={{ height: `${(m / maxMin) * 100}%` }} /><em>{d.label}</em></div>; })}
        </div>
        <p className="fig-note">棒の上の数字は分。画面を表示している間の時間を記録しています。</p>
      </Section>
      <Section title="苦手分野の分析">
        {weak ? <p className="result ng"><b>{weak.c.name}</b>正答率 {Math.round((weak.q.c / weak.q.t) * 100)}% ({weak.q.c} / {weak.q.t} 問) で、最も低い分野です。<Link to={`/terms?cat=${weak.c.id}`}>この分野の用語を見直す</Link></p> : <Empty>確認テストに 2 問以上答えた分野ができると、正答率の低い分野をここに表示します。</Empty>}
      </Section>
      <Section title="カテゴリー別の理解度">
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>カテゴリー</th><th>閲覧</th><th>定着度</th><th>テスト正答率</th></tr></thead><tbody>
          {CATEGORIES.map((c) => { const ts = termsOf(c.id), seen = ts.filter((t) => s.viewed[t.id]).length, q = s.quiz[c.id], m = avgMastery(s, ts.map((t) => t.id)); return (
            <tr key={c.id}><th>{c.name}</th><td>{seen} / {ts.length}</td><td><div className="meter small" role="img" aria-label={`定着度 ${m}%`}><span style={{ width: `${m}%` }} /></div>{m}%</td><td>{q ? `${Math.round((q.c / q.t) * 100)}% (${q.t} 問)` : '未回答'}</td></tr>); })}
        </tbody></table></div>
        <p className="fig-note">定着度は、復習リストに登録した用語の復習間隔から計算しています。間隔が 21 日に達すると 100% です。</p>
      </Section>
      <Section title="最近閲覧した用語">{recent.length ? <div className="rows">{recent.map((id) => <TermRow key={id} t={TERM_MAP[id]} />)}</div> : <Empty>まだ閲覧した用語がありません。</Empty>}</Section>
    </div>
  );
}

// ---------- 設定 ----------
export function Settings() {
  const s = useStore();
  const [msg, setMsg] = useState('');
  const [confirm, setConfirm] = useState(false);
  const file = useRef<HTMLInputElement>(null);
  const exportData = () => {
    const url = URL.createObjectURL(new Blob([actions.exportJson()], { type: 'application/json' }));
    const a = document.createElement('a'); a.href = url; a.download = `netatlas-${dayKey()}.json`; a.click(); URL.revokeObjectURL(url);
    setMsg('学習データを書き出しました。');
  };
  const importData = async (f?: File) => { if (!f) return; const err = actions.importJson(await f.text()); setMsg(err ?? '学習データを読み込みました。'); if (file.current) file.current.value = ''; };
  return (
    <div className="page narrow">
      <PageHead title="設定" />
      <Section title="表示">
        <label className="field">テーマ<select value={s.theme} onChange={(e) => setState({ theme: e.target.value as State['theme'] })}><option value="system">端末の設定に合わせる</option><option value="light">ライト</option><option value="dark">ダーク</option></select></label>
        <label className="field">用語ページで最初に表示する説明<select value={s.mode} onChange={(e) => setState({ mode: e.target.value as State['mode'] })}><option value="easy">初心者向け</option><option value="tech">技術者向け</option></select></label>
        <label className="check"><input type="checkbox" checked={s.reduceMotion} onChange={(e) => setState({ reduceMotion: e.target.checked })} />アニメーションを減らす</label>
      </Section>
      <Section title="学習データ">
        <p>学習履歴、ブックマーク、メモ、設定は、この端末のブラウザー内 (LocalStorage) にだけ保存されます。別の端末へ移すときは、書き出したファイルを読み込んでください。</p>
        <div className="btn-row">
          <button type="button" className="btn" onClick={exportData}>JSON ファイルに書き出す</button>
          <button type="button" className="btn" onClick={() => file.current?.click()}>JSON ファイルから読み込む</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => importData(e.target.files?.[0])} aria-label="読み込む JSON ファイル" />
        </div>
        {msg && <p className="step-box" role="status">{msg}</p>}
        {!confirm ? <button type="button" className="btn danger" onClick={() => setConfirm(true)}>学習データをすべて消去</button>
          : <div className="warn-box"><p><b>学習履歴、ブックマーク、メモ、設定がすべて消えます。元に戻せません。</b></p><div className="btn-row"><button type="button" className="btn danger" onClick={() => { actions.reset(); setConfirm(false); setMsg('学習データを消去しました。'); }}>消去する</button><button type="button" className="btn" onClick={() => setConfirm(false)}>キャンセル</button></div></div>}
      </Section>
      <Section title="このアプリについて">
        <dl className="facts"><dt>収録</dt><dd>用語 {TERMS.length} 語、確認問題 {QUESTIONS.length + TERMS.filter((t) => t.quiz).length} 問</dd><dt>通信</dt><dd>外部サーバーへの送信は行いません。一度開いたあとはオフラインでも利用できます。</dd><dt>復習の方式</dt><dd>SuperMemo 2 (SM-2) を 4 段階評価に簡略化した間隔反復。思い出せた用語ほど、次の復習までの間隔が長くなります。</dd><dt>内容について</dt><dd>解説は一般的な標準と代表的な実装に基づく学習用の要約です。機器の設定を行う際は、必ず各メーカーの公式ドキュメントを確認してください。</dd></dl>
      </Section>
    </div>
  );
}

// ---------- メニュー (スマートフォン用) ----------
export function Menu() {
  return (
    <div className="page">
      <PageHead title="メニュー" />
      <div className="rows">{NAV.filter((n) => n.to !== '/').map((n) => <Link key={n.to} to={n.to} className="row"><Ui name={n.icon} /><span className="row-main"><span className="row-title">{n.label}</span></span></Link>)}</div>
    </div>
  );
}
