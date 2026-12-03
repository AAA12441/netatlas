import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CATEGORIES, CAT_NAME, OSI_LAYERS, TERMS, TERM_MAP } from '../data';
import { LEVELS, type Level, type Quiz, type Term } from '../data/types';
import { SIMS } from '../data/sims';
import { searchTerms } from '../lib/search';
import { dayNumber, mastery } from '../lib/srs';
import { actions, setState, useStore } from '../lib/store';
import { Diagram, hasDiagram } from '../components/Diagrams';
import { Ui } from '../components/Icons';
import { Code, Empty, LayerStrip, LevelTag, List, PageHead, Section, Tabs, TermRow } from '../components/ui';

const EXAM = { ccna: 'CCNA', fe: '基本情報技術者試験' } as const;

export function TermList() {
  const s = useStore();
  const [sp, setSp] = useSearchParams();
  const q = sp.get('q') ?? '', cat = sp.get('cat') ?? '', level = sp.get('level') ?? '', exam = sp.get('exam') ?? '';
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (sp.get('focus')) input.current?.focus(); }, [sp]);
  const set = (k: string, v: string) => { const n = new URLSearchParams(sp); if (v) n.set(k, v); else n.delete(k); n.delete('focus'); setSp(n, { replace: true }); };

  const results = useMemo(() => {
    let list = q.trim() ? searchTerms(TERMS, q) : TERMS;
    if (cat) list = list.filter((t) => t.cat === cat);
    if (level) list = list.filter((t) => t.level === +level);
    if (exam) list = list.filter((t) => t.exam?.includes(exam as 'ccna' | 'fe'));
    return list;
  }, [q, cat, level, exam]);

  return (
    <div className="page">
      <PageHead title="用語図鑑" lead={`${TERMS.length} 語を収録。日本語、英語、略称、読みがな、別の呼び方から探せます。`} />
      <div className="search" role="search">
        <Ui name="search" />
        <input ref={input} type="search" value={q} onChange={(e) => set('q', e.target.value)} onBlur={() => actions.search(q)} placeholder="用語を検索" aria-label="用語を検索" autoComplete="off" />
      </div>
      {!q && s.searches.length > 0 && (
        <div className="chips" aria-label="検索履歴">
          {s.searches.map((x) => <button key={x} type="button" className="chip" onClick={() => set('q', x)}>{x}</button>)}
          <button type="button" className="chip ghost" onClick={actions.clearSearches}>履歴を消去</button>
        </div>
      )}
      <div className="filters">
        <label>カテゴリー<select value={cat} onChange={(e) => set('cat', e.target.value)}><option value="">すべて</option>{CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></label>
        <label>難易度<select value={level} onChange={(e) => set('level', e.target.value)}><option value="">すべて</option>{([1, 2, 3, 4] as Level[]).map((l) => <option key={l} value={l}>{LEVELS[l]}</option>)}</select></label>
        <label>資格<select value={exam} onChange={(e) => set('exam', e.target.value)}><option value="">すべて</option><option value="ccna">CCNA</option><option value="fe">基本情報技術者試験</option></select></label>
      </div>
      <p className="count" aria-live="polite">{results.length} 件</p>
      {results.length ? <div className="rows">{results.map((t) => <TermRow key={t.id} t={t} extra={s.viewed[t.id] ? <span className="seen">閲覧済み</span> : undefined} />)}</div>
        : <Empty>条件に合う用語がありません。検索語を短くするか、絞り込みを解除してください。</Empty>}
    </div>
  );
}

export function QuizBox({ quiz, onAnswer }: { quiz: Quiz; onAnswer?: (correct: boolean) => void }) {
  const [picked, setPicked] = useState<number | null>(null);
  return (
    <div className="quiz">
      <p className="quiz-q">{quiz.q}</p>
      <div className="choices">
        {quiz.choices.map((c, i) => {
          const state = picked === null ? '' : i === quiz.answer ? 'right' : i === picked ? 'wrong' : 'dim';
          return (
            <div key={i} className={`choice ${state}`}>
              <button type="button" disabled={picked !== null} onClick={() => { setPicked(i); onAnswer?.(i === quiz.answer); }}>
                <span className="choice-mark">{picked === null ? String.fromCharCode(65 + i) : i === quiz.answer ? '正解' : i === picked ? '不正解' : String.fromCharCode(65 + i)}</span>{c}
              </button>
              {picked !== null && <p className="why">{quiz.why[i]}</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

function refLink(r: string) {
  const m = r.match(/^RFC (\d+)$/);
  return m ? <a href={`https://www.rfc-editor.org/rfc/rfc${m[1]}`} target="_blank" rel="noreferrer noopener">{r} (rfc-editor.org)</a> : <span>{r}</span>;
}

export function TermDetail() {
  const { id = '' } = useParams();
  const t: Term | undefined = TERM_MAP[id];
  const s = useStore();
  useEffect(() => { if (t) actions.view(t.id); }, [t]);
  if (!t) return <div className="page"><h1>用語が見つかりません</h1><Link to="/terms" className="btn primary">用語図鑑へ戻る</Link></div>;

  const card = s.cards[t.id];
  const marked = s.bookmarks.includes(t.id);
  const sim = t.sim === 'vlan' || SIMS.some((x) => x.id === t.sim) ? t.sim : undefined;
  const related = (t.related ?? []).map((r) => TERM_MAP[r]).filter(Boolean);
  const enroll = () => setState((st) => ({ cards: { ...st.cards, [t.id]: { ease: 2.5, interval: 0, reps: 0, lapses: 0, due: dayNumber() } } }));

  return (
    <article className="page term">
      <nav className="crumbs" aria-label="現在位置"><Link to="/terms">用語図鑑</Link><span aria-hidden="true">/</span><Link to={`/terms?cat=${t.cat}`}>{CAT_NAME[t.cat]}</Link></nav>
      <header className="term-head">
        <div>
          <h1>{t.ja}</h1>
          <p className="term-names">{t.full ?? t.en}<span className="yomi">読み: {t.yomi}</span></p>
          <p className="row-meta"><LevelTag level={t.level} /><LayerStrip layers={t.layers} label />{t.exam?.map((e) => <span key={e} className="tag plain">{EXAM[e]}</span>)}</p>
        </div>
        <button type="button" className={marked ? 'btn on' : 'btn'} onClick={() => actions.toggleBookmark(t.id)} aria-pressed={marked}><Ui name="star" size={17} />{marked ? 'ブックマーク済み' : 'ブックマーク'}</button>
      </header>
      <p className="one">{t.one}</p>

      <div className="term-body">
        <div className="term-main">
          <Tabs label="説明の詳しさ" value={s.mode} onChange={(m) => setState({ mode: m })} options={[['easy', '初心者向け'], ['tech', '技術者向け']]} />
          <p className="desc">{s.mode === 'easy' ? t.easy : t.tech}</p>
          {t.analogy && s.mode === 'easy' && <p className="analogy"><b>たとえると</b>{t.analogy}</p>}

          {hasDiagram(t.diagram) && <Section title="図解"><Diagram id={t.diagram!} /></Section>}
          {sim && <Link to={`/sims/${sim}`} className="callout"><Ui name="play" /><span><b>シミュレーターで動きを確かめる</b>設定を変えたり 1 ステップずつ進めたりして、仕組みを体験できます。</span></Link>}

          {t.sim === 'tools' && <Link to={`/tools?tab=${t.cat === 'ops' ? 'time' : t.id === 'rj45' ? 'rj45' : 'poe'}`} className="callout"><Ui name="tool" /><span><b>ツールで計算する</b>実際の数値を入れて確かめられます。</span></Link>}
          {t.uses && <Section title="使われる場面"><List items={t.uses} /></Section>}
          {(t.pros || t.cons) && (
            <Section title="メリットとデメリット">
              <div className="two">{t.pros && <div><h3>メリット</h3><List items={t.pros} /></div>}{t.cons && <div><h3>デメリット</h3><List items={t.cons} /></div>}</div>
            </Section>
          )}
          {(t.layers || t.ports) && (
            <Section title="層とポート番号">
              <dl className="facts">
                {t.layers && <><dt>OSI 参照モデル</dt><dd>{t.layers.map((l) => `第 ${l} 層 (${OSI_LAYERS[l]})`).join('、')}</dd></>}
                {t.ports && <><dt>ポート番号</dt><dd>{t.ports.join('、')}</dd></>}
              </dl>
            </Section>
          )}
          {t.config && <Section title="設定例"><h3>{t.config.title}</h3><Code code={t.config.code} />{t.config.note && <p className="fig-note">{t.config.note} 実機に投入する前に、影響範囲の確認と設定のバックアップを行ってください。</p>}</Section>}
          {t.faults && <Section title="よくある障害"><List items={t.faults} /></Section>}
          {t.pitfalls && <Section title="間違えやすいポイント"><List items={t.pitfalls} /></Section>}
          {t.quiz && <Section title="理解度チェック"><QuizBox key={t.id} quiz={t.quiz} onAnswer={(ok) => actions.quiz(`term:${t.id}`, t.cat, ok)} /></Section>}
          {t.refs && <Section title="参考資料"><ul className="list">{t.refs.map((r) => <li key={r}>{refLink(r)}</li>)}</ul></Section>}
        </div>

        <aside className="term-side">
          <section className="panel">
            <h2>復習</h2>
            {card
              ? <><div className="meter" role="img" aria-label={`定着度 ${mastery(card)}%`}><span style={{ width: `${mastery(card)}%` }} /></div><p className="fig-note">定着度 {mastery(card)}%。次回の復習は {Math.max(0, card.due - dayNumber())} 日後です。</p></>
              : <><p className="fig-note">登録すると、忘れかけた頃に「今日の復習」に表示されます。</p><button type="button" className="btn primary" onClick={enroll}>復習リストに追加</button></>}
          </section>
          {related.length > 0 && (
            <section className="panel"><h2>関連用語</h2><ul className="rel">{related.map((r) => <li key={r.id}><Link to={`/terms/${r.id}`}><b>{r.ja}</b><span>{r.one}</span></Link></li>)}</ul></section>
          )}
          <section className="panel">
            <h2><label htmlFor="note">個人メモ</label></h2>
            <textarea id="note" key={t.id} defaultValue={s.notes[t.id] ?? ''} onBlur={(e) => actions.note(t.id, e.target.value)} rows={4} placeholder="現場での設定値や気付きを残せます。入力欄を離れると保存されます。" />
          </section>
        </aside>
      </div>
    </article>
  );
}
