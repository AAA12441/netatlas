import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { CAT_NAME, OSI_LAYERS, TERMS, TERM_MAP } from '../data';
import { COMMANDS, type Os } from '../data/commands';
import { COMPARES } from '../data/compares';
import { DEVICES, type Device, type Port } from '../data/devices';
import { TROUBLES, type FlowNode } from '../data/troubles';
import { LEVELS } from '../data/types';
import { norm } from '../lib/search';
import { DeviceIcon, Ui } from '../components/Icons';
import { Diagram } from '../components/Diagrams';
import { Code, Empty, List, PageHead, Section, Tabs } from '../components/ui';

// ---------- 機器図鑑 ----------
const PW: Record<Port['kind'], number> = { rj45: 30, sfp: 36, console: 30, usb: 22, power: 46, led: 14, fiber: 26, reset: 14 };

function Panel({ ports, sel, onSel, title }: { ports: Port[]; sel: Port | null; onSel: (p: Port) => void; title: string }) {
  let x = 22;
  const groups = ports.map((p) => {
    const n = p.count ?? 1, w = n * PW[p.kind] + (n - 1) * 5, g = { p, x, w, n };
    x += w + 20;
    return g;
  });
  const total = Math.max(x + 2, 300);
  return (
    <svg viewBox={`0 0 ${total} 96`} className="diagram panel-svg" style={{ maxWidth: total * 1.25 }} role="group" aria-label={title}>
      <rect x="4" y="6" width={total - 8} height="58" rx="6" className="chassis" />
      {groups.map(({ p, x: gx, w, n }) => (
        <g key={p.label} className={`port ${p.kind}${sel === p ? ' sel' : ''}`} onClick={() => onSel(p)} tabIndex={0} role="button" aria-label={`${p.label}: ${p.role}`} aria-pressed={sel === p}
          onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSel(p); } }}>
          <rect x={gx - 5} y="10" width={w + 10} height="82" rx="5" className="port-hit" />
          {Array.from({ length: n }, (_, i) => {
            const px = gx + i * (PW[p.kind] + 5), pw = PW[p.kind];
            switch (p.kind) {
              case 'led': return <circle key={i} cx={px + pw / 2} cy="35" r="5" />;
              case 'reset': return <circle key={i} cx={px + pw / 2} cy="35" r="3.5" />;
              case 'rj45': case 'console': return <path key={i} d={`M${px} 22h${pw}v22h-8v5h-${pw - 16}v-5h-8z`} />;
              case 'sfp': return <g key={i}><rect x={px} y="24" width={pw} height="22" rx="2" /><path d={`M${px + 5} 41h${pw - 10}`} /></g>;
              case 'usb': return <rect key={i} x={px} y="29" width={pw} height="11" rx="1.5" />;
              case 'fiber': return <g key={i}><rect x={px} y="25" width={pw} height="20" rx="3" /><circle cx={px + pw / 2} cy="35" r="4" /></g>;
              case 'power': return <g key={i}><path d={`M${px + 6} 20h${pw - 12}l6 7v19h-${pw}v-19z`} /><path d={`M${px + 14} 31v8M${px + 23} 28v8M${px + 32} 31v8`} /></g>;
            }
          })}
          <text x={gx + w / 2} y="82" textAnchor="middle">{p.label}</text>
        </g>
      ))}
    </svg>
  );
}

function DeviceView({ d }: { d: Device }) {
  const [sel, setSel] = useState<Port | null>(null);
  return (
    <div>
      <div className="dev-head"><DeviceIcon kind={d.icon} size={52} /><div><h2>{d.name}</h2><p>{d.role}</p><Link to={`/terms/${d.term}`}>用語の解説を読む</Link></div></div>
      <Section title="外観とポート">
        <h3>前面</h3><Panel ports={d.front} sel={sel} onSel={setSel} title={`${d.name} の前面`} />
        <h3>背面</h3><Panel ports={d.back} sel={sel} onSel={setSel} title={`${d.name} の背面`} />
        <p className="port-info" aria-live="polite">{sel ? <><b>{sel.label}</b>{sel.role}</> : '図のポートやランプを選ぶと、役割を表示します。'}</p>
        <table className="tbl"><thead><tr><th>名称</th><th>位置</th><th>役割</th></tr></thead><tbody>
          {[...d.front.map((p) => [p, '前面'] as const), ...d.back.map((p) => [p, '背面'] as const)].map(([p, side]) => <tr key={side + p.label} className={sel === p ? 'hl' : ''}><td>{p.label}</td><td>{side}</td><td>{p.role}</td></tr>)}
        </tbody></table>
        <p className="fig-note">イラストは一般的な構成を示したオリジナルの模式図で、特定の製品ではありません。ポートの数や配置は製品ごとに異なります。</p>
      </Section>
      <Section title="LED ランプの一般的な意味">
        <table className="tbl"><thead><tr><th>状態</th><th>意味</th></tr></thead><tbody>{d.leds.map(([a, b]) => <tr key={a}><td>{a}</td><td>{b}</td></tr>)}</tbody></table>
        <p className="fig-note">色と点滅の意味はメーカーや機種で異なります。実機ではマニュアルを確認してください。</p>
      </Section>
      <div className="two">
        <Section title="主な用途"><List items={d.uses} /></Section>
        <Section title="接続方法と配置"><p>{d.connect}</p><p>配置: {d.place}</p></Section>
      </div>
      <div className="two">
        <Section title="選定時に確認するスペック"><List items={d.specs} /></Section>
        <Section title="よくある故障と設定ミス"><List items={d.faults} /></Section>
      </div>
    </div>
  );
}

export function Devices() {
  const [sp, setSp] = useSearchParams();
  const d = DEVICES.find((x) => x.id === sp.get('d')) ?? DEVICES[0];
  return (
    <div className="page">
      <PageHead title="機器図鑑" lead="機器の外観、ポートの役割、ランプの読み方、選び方をまとめています。" />
      <Tabs label="機器の種類" value={d.id} onChange={(v) => setSp({ d: v }, { replace: true })} options={DEVICES.map((x) => [x.id, x.name])} />
      <DeviceView key={d.id} d={d} />
    </div>
  );
}

// ---------- コマンド辞典 ----------
export function Commands() {
  const [os, setOs] = useState<Os | 'all'>('all');
  const [kind, setKind] = useState<'all' | 'show' | 'change'>('all');
  const [q, setQ] = useState('');
  const list = COMMANDS.filter((c) => (os === 'all' || c.os.includes(os)) && (kind === 'all' || c.change === (kind === 'change')) && (!q || norm(c.cmd + c.purpose).includes(norm(q))));
  return (
    <div className="page">
      <PageHead title="コマンド辞典" lead="目的、書式、出力の読み方、異常の見分け方をまとめています。実行結果はすべて架空の学習用データです。" />
      <div className="search" role="search"><Ui name="search" /><input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="コマンド名や目的で検索" aria-label="コマンドを検索" /></div>
      <Tabs label="対象の OS" value={os} onChange={setOs} options={[['all', 'すべて'], ['Windows', 'Windows'], ['Linux', 'Linux'], ['Cisco IOS', 'Cisco IOS']]} />
      <Tabs label="コマンドの種類" value={kind} onChange={setKind} options={[['all', 'すべて'], ['show', '状態確認のみ'], ['change', '設定を変更する']]} />
      <p className="count" aria-live="polite">{list.length} 件</p>
      {list.length === 0 && <Empty>条件に合うコマンドがありません。</Empty>}
      {list.map((c) => (
        <details key={c.id} className="cmd">
          <summary>
            <code>{c.cmd}</code>
            <span className={c.change ? 'tag danger' : 'tag safe'}>{c.change ? '設定を変更する' : '状態確認のみ'}</span>
            <span className="cmd-os">{c.os.join(' / ')}</span>
            <span className="cmd-purpose">{c.purpose}</span>
          </summary>
          <div className="cmd-body">
            {c.change && <p className="warn-box"><b>このコマンドは設定や状態を変更します。</b>実行前に影響範囲を確認し、現在の設定を控えてください。</p>}
            <h3>書式</h3><Code code={c.syntax} />
            {c.opts && <><h3>主なオプション</h3><table className="tbl"><tbody>{c.opts.map(([a, b]) => <tr key={a}><td><code>{a}</code></td><td>{b}</td></tr>)}</tbody></table></>}
            <h3>実行結果の例 (架空のデータ)</h3><Code code={c.sample} copy={false} />
            <h3>{c.change ? '実行するとどうなるか' : '出力の読み方'}</h3><List items={c.read} />
            <h3>{c.change ? '注意点と戻し方' : '異常時の見分け方'}</h3><List items={c.abnormal} />
            {c.term && TERM_MAP[c.term] && <p><Link to={`/terms/${c.term}`}>関連用語: {TERM_MAP[c.term].ja}</Link></p>}
          </div>
        </details>
      ))}
    </div>
  );
}

// ---------- 技術比較 ----------
export function ComparePage() {
  const [sp, setSp] = useSearchParams();
  const mode = sp.get('a') ? 'free' : 'preset';
  const c = COMPARES.find((x) => x.id === sp.get('id')) ?? COMPARES[0];
  const a = TERM_MAP[sp.get('a') ?? ''] ?? TERM_MAP['tcp'], b = TERM_MAP[sp.get('b') ?? ''] ?? TERM_MAP['udp'];
  const sorted = useMemo(() => [...TERMS].sort((x, y) => x.ja.localeCompare(y.ja, 'ja')), []);
  const rows: [string, (t: typeof a) => string][] = [
    ['一言で', (t) => t.one], ['カテゴリー', (t) => CAT_NAME[t.cat]], ['難易度', (t) => LEVELS[t.level]],
    ['OSI 参照モデル', (t) => t.layers?.map((l) => `第 ${l} 層 ${OSI_LAYERS[l]}`).join('、') ?? ''], ['ポート番号', (t) => t.ports?.join('、') ?? ''],
    ['使われる場面', (t) => t.uses?.join(' / ') ?? ''], ['メリット', (t) => t.pros?.join(' / ') ?? ''], ['デメリット', (t) => t.cons?.join(' / ') ?? ''], ['技術的な説明', (t) => t.tech],
  ];
  return (
    <div className="page">
      <PageHead title="技術比較" lead="似た用語の違いを、表と図、使い分けの目安で確認できます。" />
      <Tabs label="比較の方法" value={mode} onChange={(m) => setSp(m === 'free' ? { a: a.id, b: b.id } : { id: c.id }, { replace: true })} options={[['preset', '定番の比較'], ['free', '用語を選んで比較']]} />
      {mode === 'preset' ? (
        <>
          <label className="field">比較する組み合わせ<select value={c.id} onChange={(e) => setSp({ id: e.target.value }, { replace: true })}>{COMPARES.map((x) => <option key={x.id} value={x.id}>{x.title}</option>)}</select></label>
          <h2>{c.title}</h2>
          <p className="one">{c.diff}</p>
          <div className="tbl-wrap"><table className="tbl cmp"><thead><tr><th>観点</th>{c.cols.map((x) => <th key={x}>{x}</th>)}</tr></thead><tbody>{c.rows.map((r) => <tr key={r[0]}>{r.map((x, i) => (i === 0 ? <th key={i}>{x}</th> : <td key={i}>{x}</td>))}</tr>)}</tbody></table></div>
          {c.diagram && <Section title="構成図"><Diagram id={c.diagram} /></Section>}
          <Section title="使い分けの目安"><p>{c.when}</p></Section>
          <Section title="それぞれの解説"><div className="chips">{c.terms.map((id) => <Link key={id} to={`/terms/${id}`} className="chip">{TERM_MAP[id].ja}</Link>)}</div></Section>
        </>
      ) : (
        <>
          <div className="filters">
            {(['a', 'b'] as const).map((k) => (
              <label key={k}>{k === 'a' ? '用語 1' : '用語 2'}<select value={(k === 'a' ? a : b).id} onChange={(e) => setSp({ a: a.id, b: b.id, [k]: e.target.value }, { replace: true })}>{sorted.map((t) => <option key={t.id} value={t.id}>{t.ja}</option>)}</select></label>
            ))}
          </div>
          <div className="tbl-wrap"><table className="tbl cmp"><thead><tr><th>観点</th><th><Link to={`/terms/${a.id}`}>{a.ja}</Link></th><th><Link to={`/terms/${b.id}`}>{b.ja}</Link></th></tr></thead>
            <tbody>{rows.filter(([, f]) => f(a) || f(b)).map(([name, f]) => <tr key={name}><th>{name}</th><td>{f(a) || '該当なし'}</td><td>{f(b) || '該当なし'}</td></tr>)}</tbody></table></div>
          <p className="fig-note">各用語の収録データを並べた表です。役割が大きく異なる用語どうしでは、比較として意味を持たない行もあります。</p>
        </>
      )}
    </div>
  );
}

// ---------- トラブルシューティング ----------
export function TroubleList() {
  const groups = [...new Set(TROUBLES.map((t) => t.group))];
  return (
    <div className="page">
      <PageHead title="トラブルシューティング" lead="症状から原因の候補、確認手順、対処までをたどれます。「対話式」の付いた項目は、質問に答えて原因を絞り込めます。" />
      {groups.map((g) => (
        <Section key={g} title={g}>
          <div className="rows">{TROUBLES.filter((t) => t.group === g).map((t) => (
            <Link key={t.id} to={`/trouble/${t.id}`} className="row"><span className="row-main"><span className="row-title">{t.title}</span><span className="row-desc">{t.symptoms[0]}</span></span>{t.flow && <span className="tag plain">対話式</span>}</Link>
          ))}</div>
        </Section>
      ))}
    </div>
  );
}

function Flow({ flow }: { flow: Record<string, FlowNode> }) {
  const [trail, setTrail] = useState<{ id: string; ans?: boolean }[]>([{ id: 'start' }]);
  const cur = flow[trail[trail.length - 1].id];
  const answer = (yes: boolean) => {
    if (!('q' in cur)) return;
    setTrail((t) => [...t.slice(0, -1), { ...t[t.length - 1], ans: yes }, { id: yes ? cur.yes : cur.no }]);
  };
  return (
    <div className="flow">
      <ol className="flow-trail">
        {trail.slice(0, -1).map((s, i) => { const n = flow[s.id]; return 'q' in n ? <li key={i}><span>{n.q}</span><b>{s.ans ? 'はい' : 'いいえ'}</b></li> : null; })}
      </ol>
      {'q' in cur ? (
        <div className="flow-q" aria-live="polite">
          <p>{cur.q}</p>{cur.hint && <small>{cur.hint}</small>}
          <div className="btn-row"><button type="button" className="btn primary" onClick={() => answer(true)}>はい</button><button type="button" className="btn" onClick={() => answer(false)}>いいえ</button></div>
        </div>
      ) : (
        <div className="flow-result" aria-live="polite"><h3>原因の候補</h3><p><b>{cur.result}</b></p><h3>次に行うこと</h3><List items={cur.action} /></div>
      )}
      <div className="btn-row">
        {trail.length > 1 && <button type="button" className="btn small" onClick={() => setTrail((t) => t.slice(0, -1).map((x, i, arr) => (i === arr.length - 1 ? { id: x.id } : x)))}>1 つ戻る</button>}
        {trail.length > 1 && <button type="button" className="btn small" onClick={() => setTrail([{ id: 'start' }])}>最初からやり直す</button>}
      </div>
    </div>
  );
}

export function TroubleDetail() {
  const { id } = useParams();
  const t = TROUBLES.find((x) => x.id === id);
  if (!t) return <div className="page"><h1>項目が見つかりません</h1><Link to="/trouble" className="btn primary">一覧へ戻る</Link></div>;
  return (
    <article className="page">
      <nav className="crumbs" aria-label="現在位置"><Link to="/trouble">トラブルシューティング</Link><span aria-hidden="true">/</span><span>{t.group}</span></nav>
      <PageHead title={t.title} />
      {t.flow && <Section title="質問に答えて原因を絞り込む"><Flow key={t.id} flow={t.flow} /></Section>}
      <div className="two"><Section title="症状"><List items={t.symptoms} /></Section><Section title="考えられる原因"><List items={t.causes} /></Section></div>
      <Section title="確認する項目"><List items={t.checks} /></Section>
      <Section title="確認コマンド"><div className="chips">{t.cmds.map((c) => { const cmd = COMMANDS.find((x) => x.id === c); return cmd ? <Link key={c} to="/commands" className="chip"><code>{cmd.cmd}</code></Link> : null; })}</div></Section>
      <div className="two"><Section title="正常時の状態"><p>{t.normal}</p></Section><Section title="異常時の状態"><p>{t.abnormal}</p></Section></div>
      <Section title="対処方法"><List items={t.fix} /></Section>
      {t.caution && (
        <Section title="設定変更を伴う対処の注意">
          <dl className="facts warn"><dt>影響範囲</dt><dd>{t.caution.impact}</dd><dt>事前確認</dt><dd>{t.caution.pre}</dd><dt>バックアップ</dt><dd>{t.caution.backup}</dd><dt>切り戻し</dt><dd>{t.caution.rollback}</dd></dl>
        </Section>
      )}
      <Section title="関連用語"><div className="chips">{t.terms.filter((x) => TERM_MAP[x]).map((x) => <Link key={x} to={`/terms/${x}`} className="chip">{TERM_MAP[x].ja}</Link>)}</div></Section>
    </article>
  );
}
