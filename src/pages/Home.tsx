import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CATEGORIES, TERMS, TERM_MAP, termOfDay, termsOf } from '../data';
import { COMMANDS } from '../data/commands';
import { ROADMAP } from '../data/roadmap';
import { SIMS } from '../data/sims';
import { searchTerms } from '../lib/search';
import { dayNumber, isDue } from '../lib/srs';
import { actions, streak, useStore } from '../lib/store';
import { Ui } from '../components/Icons';
import { Diagram, hasDiagram } from '../components/Diagrams';
import { LayerStrip, LevelTag, TermRow } from '../components/ui';

export default function Home() {
  const s = useStore();
  const nav = useNavigate();
  const [q, setQ] = useState('');
  const hits = useMemo(() => (q.trim() ? searchTerms(TERMS, q).slice(0, 6) : []), [q]);
  const today = termOfDay();
  const due = Object.entries(s.cards).filter(([id, c]) => TERM_MAP[id] && isDue(c, dayNumber())).length;
  const viewed = TERMS.filter((t) => s.viewed[t.id]).length;
  const nextStep = ROADMAP.findIndex((st) => st.terms.some((id) => !s.viewed[id]));
  const step = ROADMAP[nextStep === -1 ? ROADMAP.length - 1 : nextStep];
  const submit = (e: React.FormEvent) => { e.preventDefault(); if (q.trim()) { actions.search(q); nav(`/terms?q=${encodeURIComponent(q.trim())}`); } };

  return (
    <div className="page home">
      <section className="hero">
        <h1><span>ネットワークの用語を、</span><span>図で引く。</span></h1>
        <p className="lead">用語 {TERMS.length} 語、コマンド {COMMANDS.length} 件、シミュレーター {SIMS.length + 1} 種を収録。現場での調べ物にも、毎日の学習にも。</p>
        <form className="search big" role="search" onSubmit={submit}>
          <Ui name="search" size={22} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="用語・略称・読みで検索 (例: VLAN、タグ、でぃーえいちしーぴー)" aria-label="用語を検索" autoComplete="off" />
          <button type="submit" className="btn primary">検索</button>
        </form>
        {hits.length > 0 && (
          <ul className="suggest" aria-label="検索候補">
            {hits.map((t) => <li key={t.id}><Link to={`/terms/${t.id}`} onClick={() => actions.search(q)}><b>{t.ja}</b><span>{t.one}</span></Link></li>)}
          </ul>
        )}
        {q.trim() && hits.length === 0 && <p className="empty">「{q}」に一致する用語はありません。別の表記や略称で試してください。</p>}
      </section>

      <div className="home-grid">
        <section className="panel today">
          <h2>今日の用語</h2>
          <Link to={`/terms/${today.id}`} className="today-title">{today.ja}</Link>
          <p className="row-meta"><LevelTag level={today.level} /><LayerStrip layers={today.layers} label /></p>
          <p>{today.easy}</p>
          {hasDiagram(today.diagram) && <Diagram id={today.diagram!} />}
          <Link to={`/terms/${today.id}`} className="btn">解説を読む</Link>
        </section>

        <div className="stack">
          <section className="panel">
            <h2>今日の復習</h2>
            {due > 0
              ? <><p className="stat"><b>{due}</b> 語が復習のタイミングです</p><Link to="/study" className="btn primary">復習を始める</Link></>
              : <><p>復習待ちの用語はありません。用語ページの「復習リストに追加」から登録すると、忘れかけた頃にここへ表示されます。</p><Link to="/study" className="btn">確認テストに挑戦する</Link></>}
          </section>
          <section className="panel">
            <h2>学習の進み具合</h2>
            <div className="meter" role="img" aria-label={`${TERMS.length} 語中 ${viewed} 語を閲覧済み`}><span style={{ width: `${(viewed / TERMS.length) * 100}%` }} /></div>
            <p className="stat-line"><span><b>{viewed}</b> / {TERMS.length} 語を閲覧</span><span>連続 <b>{streak(s)}</b> 日</span></p>
            <Link to="/roadmap" className="next-step"><small>ロードマップの次のステップ</small><b>{ROADMAP.indexOf(step) + 1}. {step.title}</b><span>{step.goal}</span></Link>
          </section>
        </div>
      </div>

      {s.recent.length > 0 && (
        <section className="sec">
          <h2>最近閲覧した用語</h2>
          <div className="chips">{s.recent.filter((id) => TERM_MAP[id]).slice(0, 8).map((id) => <Link key={id} to={`/terms/${id}`} className="chip">{TERM_MAP[id].ja}</Link>)}</div>
        </section>
      )}

      <section className="sec">
        <h2>カテゴリー</h2>
        <div className="cat-grid">
          {CATEGORIES.map((c) => (
            <Link key={c.id} to={`/terms?cat=${c.id}`} className="cat">
              <b>{c.name}</b><span>{c.desc}</span><small>{termsOf(c.id).length} 語</small>
            </Link>
          ))}
        </div>
      </section>

      <div className="two">
        <section className="sec">
          <h2>動かして理解する</h2>
          <div className="rows">
            {[['vlan', 'VLAN シミュレーター', 'ポートの設定を変えて、PC 間の通信可否と経路を確かめる。'], ['dhcp', 'DHCP シミュレーター', 'アドレス取得の 4 段階と、失敗する 4 つのケース。'], ['nat', 'NAT シミュレーター', 'アドレスとポートが書き換わり、NAT テーブルが増える様子。']].map(([id, name, d]) => (
              <Link key={id} to={`/sims/${id}`} className="row"><span className="row-main"><span className="row-title">{name}</span><span className="row-desc">{d}</span></span><Ui name="play" /></Link>
            ))}
          </div>
        </section>
        <section className="sec">
          <h2>よく使うツール</h2>
          <div className="rows">
            {[['subnet', 'サブネット計算', 'ネットワークアドレス、範囲、ホスト数を一度に計算。'], ['port', 'ポート番号検索', '番号からもサービス名からも引ける。'], ['poe', 'PoE 電力予算', '接続機器の合計が、スイッチの給電能力に収まるか確認。']].map(([id, name, d]) => (
              <Link key={id} to={`/tools?tab=${id}`} className="row"><span className="row-main"><span className="row-title">{name}</span><span className="row-desc">{d}</span></span><Ui name="tool" /></Link>
            ))}
          </div>
        </section>
      </div>

      {s.bookmarks.length > 0 && (
        <section className="sec"><h2>ブックマーク</h2><div className="rows">{s.bookmarks.filter((id) => TERM_MAP[id]).slice(0, 3).map((id) => <TermRow key={id} t={TERM_MAP[id]} />)}</div></section>
      )}
    </div>
  );
}
