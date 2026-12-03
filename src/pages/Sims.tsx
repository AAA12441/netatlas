import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { TERM_MAP } from '../data';
import { SIMS, type Sim } from '../data/sims';
import { useStore } from '../lib/store';
import { VLANS, defaultCfg, simulate, type Pc, type Uplink, type VlanCfg } from '../lib/vlan';
import { Seq } from '../components/Seq';
import { Topo, type TopoSpec } from '../components/Topo';
import { Ui } from '../components/Icons';
import { PageHead, Section, Tabs } from '../components/ui';

const NOTE = '教育目的の簡易シミュレーションです。実機の動作を完全に再現するものではなく、タイマーや細かなオプションは省略しています。';

// ---------- 再生コントロール (全シミュレーター共通) ----------
function usePlayer(total: number, resetKey: string) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  useEffect(() => { setStep(0); setPlaying(false); }, [resetKey]);
  useEffect(() => {
    if (!playing) return;
    if (step >= total) { setPlaying(false); return; }
    const id = window.setTimeout(() => setStep((s) => s + 1), 1900 / speed);
    return () => clearTimeout(id);
  }, [playing, step, total, speed]);
  return { step, playing, speed, setSpeed, total,
    toggle: () => { if (step >= total) { setStep(0); setPlaying(true); } else setPlaying((p) => !p); },
    next: () => { setPlaying(false); setStep((s) => Math.min(total, s + 1)); },
    prev: () => { setPlaying(false); setStep((s) => Math.max(0, s - 1)); },
    reset: () => { setPlaying(false); setStep(0); } };
}

function PlayerBar({ p }: { p: ReturnType<typeof usePlayer> }) {
  return (
    <div className="player" role="group" aria-label="再生コントロール">
      <button type="button" className="btn primary" onClick={p.toggle}>{p.playing ? '一時停止' : p.step >= p.total ? 'もう一度再生' : '再生'}</button>
      <button type="button" className="btn" onClick={p.prev} disabled={p.step === 0}>1 つ戻る</button>
      <button type="button" className="btn" onClick={p.next} disabled={p.step >= p.total}>1 ステップ進む</button>
      <button type="button" className="btn" onClick={p.reset} disabled={p.step === 0}>リセット</button>
      <label className="speed">速度<select value={p.speed} onChange={(e) => p.setSpeed(+e.target.value)}><option value={0.5}>0.5 倍</option><option value={1}>1 倍</option><option value={2}>2 倍</option></select></label>
      <span className="player-pos" aria-live="polite">{p.step} / {p.total}</span>
    </div>
  );
}

// ---------- 一覧 ----------
export function SimList() {
  return (
    <div className="page">
      <PageHead title="シミュレーター" lead="通信の流れを 1 ステップずつ進めたり、設定を変えて結果を確かめたりできます。" />
      <div className="rows">
        <Link to="/sims/vlan" className="row"><span className="row-main"><span className="row-title">VLAN シミュレーター</span><span className="row-desc">ポートの VLAN、トランクの許可 VLAN、ネイティブ VLAN、VLAN 間ルーティングを変えて、PC 間の通信可否を確かめる。</span></span><Ui name="play" /></Link>
        {SIMS.map((s) => <Link key={s.id} to={`/sims/${s.id}`} className="row"><span className="row-main"><span className="row-title">{s.title}</span><span className="row-desc">{s.desc}</span><span className="row-meta">{s.scenarios.map((x) => x.title).join(' / ')}</span></span><Ui name="play" /></Link>)}
      </div>
      <p className="fig-note">{NOTE}</p>
    </div>
  );
}

export function SimPage() {
  const { id } = useParams();
  if (id === 'vlan') return <VlanSim />;
  const sim = SIMS.find((s) => s.id === id);
  if (!sim) return <div className="page"><h1>シミュレーターが見つかりません</h1><Link to="/sims" className="btn primary">一覧へ戻る</Link></div>;
  return <SeqSim key={sim.id} sim={sim} />;
}

// ---------- シーケンス型 (DHCP / ARP / DNS / TCP / NAT) ----------
function SeqSim({ sim }: { sim: Sim }) {
  const reduce = useStore().reduceMotion;
  const [sid, setSid] = useState(sim.scenarios[0].id);
  const sc = sim.scenarios.find((s) => s.id === sid)!;
  const p = usePlayer(sc.steps.length, sid);
  const cur = p.step > 0 ? sc.steps[p.step - 1] : null;
  const table = [...sc.steps.slice(0, p.step)].reverse().find((s) => s.table)?.table;
  const done = p.step >= sc.steps.length;
  return (
    <div className="page">
      <nav className="crumbs" aria-label="現在位置"><Link to="/sims">シミュレーター</Link></nav>
      <PageHead title={sim.title} lead={sim.desc} />
      <Tabs label="シナリオ" value={sid} onChange={setSid} options={sim.scenarios.map((s) => [s.id, s.title])} />
      <p className="scenario-sum">{sc.summary}</p>
      <div className="sim-grid">
        <div className="fig"><Seq actors={sc.actors} steps={sc.steps} shown={p.step} active={p.step - 1} animate={!reduce} dur={0.9 / p.speed} /></div>
        <div className="sim-side">
          <PlayerBar p={p} />
          <div className="step-box" aria-live="polite">
            {cur ? <><h3>ステップ {p.step}: {cur.label}</h3><p>{cur.detail}</p></> : <p>「再生」または「1 ステップ進む」で開始します。</p>}
          </div>
          {table && (
            <div className="tbl-wrap"><table className="tbl"><caption>{table.title}</caption><thead><tr>{table.head.map((h) => <th key={h}>{h}</th>)}</tr></thead><tbody>{table.rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j}>{c}</td>)}</tr>)}</tbody></table></div>
          )}
          {done && <p className={sc.ok ? 'result ok' : 'result ng'}><b>{sc.ok ? '通信成功' : '通信できない'}</b>{sc.outcome}</p>}
        </div>
      </div>
      <p className="fig-note">{NOTE}</p>
      {TERM_MAP[sim.term] && <p><Link to={`/terms/${sim.term}`}>用語の解説: {TERM_MAP[sim.term].ja}</Link></p>}
    </div>
  );
}

// ---------- VLAN シミュレーター ----------
const PCS: Pc[] = ['A', 'B', 'C', 'D'];
const PRESETS: [string, string, (c: VlanCfg) => void][] = [
  ['ok', '正常な設定に戻す', () => {}],
  ['allow', '許可 VLAN の追加漏れ', (c) => { c.sw2.allowed = [20, 30]; }],
  ['access', '片側がアクセスポートのまま', (c) => { c.sw2 = { mode: 'access', allowed: [], native: 1 }; }],
  ['native', 'ネイティブ VLAN の不一致', (c) => { c.sw1.native = 10; c.sw2.native = 20; }],
  ['pcvlan', 'ポートの VLAN 割り当て間違い', (c) => { c.pc.C = 30; }],
];

function UplinkForm({ name, u, onChange }: { name: string; u: Uplink; onChange: (u: Uplink) => void }) {
  return (
    <fieldset className="cfg">
      <legend>{name} のスイッチ間ポート</legend>
      <label>モード<select value={u.mode} onChange={(e) => onChange({ ...u, mode: e.target.value as Uplink['mode'], allowed: e.target.value === 'trunk' && !u.allowed.length ? [...VLANS] : u.allowed })}><option value="trunk">トランク (タグ付き)</option><option value="access">アクセス (タグなし)</option></select></label>
      <label>{u.mode === 'trunk' ? 'ネイティブ VLAN (PVID)' : 'アクセス VLAN (PVID)'}<select value={u.native} onChange={(e) => onChange({ ...u, native: +e.target.value })}>{[1, ...VLANS].map((v) => <option key={v} value={v}>{v}</option>)}</select></label>
      {u.mode === 'trunk' && (
        <div className="checks" role="group" aria-label={`${name} の許可 VLAN`}>
          <span>許可 VLAN</span>
          {VLANS.map((v) => <label key={v}><input type="checkbox" checked={u.allowed.includes(v)} onChange={(e) => onChange({ ...u, allowed: e.target.checked ? [...u.allowed, v].sort((a, b) => a - b) : u.allowed.filter((x) => x !== v) })} />{v}</label>)}
        </div>
      )}
    </fieldset>
  );
}

function VlanSim() {
  const [cfg, setCfg] = useState<VlanCfg>(defaultCfg);
  const [src, setSrc] = useState<Pc>('A');
  const [dst, setDst] = useState<Pc>('C');
  const res = useMemo(() => simulate(cfg, src, dst), [cfg, src, dst]);
  const p = usePlayer(res.hops.length, JSON.stringify([cfg, src, dst]));
  const done = p.step >= res.hops.length;
  const both = cfg.sw1.mode === 'trunk' && cfg.sw2.mode === 'trunk';
  const upLabel = (u: Uplink) => (u.mode === 'trunk' ? `トランク 許可 ${u.allowed.join(',') || 'なし'} / ネイティブ ${u.native}` : `アクセス VLAN ${u.native}`);
  const spec: TopoSpec = {
    w: 640, h: 236, caption: `VLAN シミュレーターの構成図。PC-${src} から PC-${dst} への通信経路を表示。`,
    nodes: [
      ...PCS.map((k, i) => ({ id: k, kind: 'pc' as const, label: `PC-${k}`, sub: `VLAN ${cfg.pc[k]}`, x: i < 2 ? 70 : 570, y: i % 2 ? 160 : 50 })),
      { id: 'SW1', kind: cfg.routing ? 'l3switch' : 'switch', label: 'SW1', sub: cfg.routing ? 'VLAN 間ルーティング有効' : undefined, x: 230, y: 105 },
      { id: 'SW2', kind: 'switch', label: 'SW2', x: 410, y: 105 },
    ],
    links: [{ a: 'A', b: 'SW1' }, { a: 'B', b: 'SW1' }, { a: 'SW2', b: 'C' }, { a: 'SW2', b: 'D' }, { a: 'SW1', b: 'SW2', kind: both ? 'trunk' : 'eth' }],
  };
  const shownPath = done ? res.path : [];
  const pick = (id: string) => { if (PCS.includes(id as Pc) && id !== src) setDst(id as Pc); };
  const apply = (fn: (c: VlanCfg) => void) => { const c = defaultCfg(); c.routing = false; fn(c); setCfg(c); };

  return (
    <div className="page">
      <nav className="crumbs" aria-label="現在位置"><Link to="/sims">シミュレーター</Link></nav>
      <PageHead title="VLAN シミュレーター" lead="ポートの設定を変えて、PC 間でフレームが届くかどうか、どのポートを通るかを確かめます。" />
      <div className="sim-grid">
        <div>
          <div className="fig"><Topo spec={spec} path={shownPath} onNode={pick} /></div>
          <dl className="facts compact"><dt>SW1 側</dt><dd>{upLabel(cfg.sw1)}</dd><dt>SW2 側</dt><dd>{upLabel(cfg.sw2)}</dd></dl>
          <div className="filters">
            <label>送信元<select value={src} onChange={(e) => { const v = e.target.value as Pc; setSrc(v); if (v === dst) setDst(PCS.find((x) => x !== v)!); }}>{PCS.map((k) => <option key={k} value={k}>PC-{k}</option>)}</select></label>
            <label>宛先<select value={dst} onChange={(e) => setDst(e.target.value as Pc)}>{PCS.filter((k) => k !== src).map((k) => <option key={k} value={k}>PC-{k}</option>)}</select></label>
          </div>
          <PlayerBar p={p} />
          <ol className="hops" aria-live="polite">
            {res.hops.slice(0, p.step).map((h, i) => <li key={i} className={h.state}><b>{h.at}</b><span>{h.state === 'ng' ? '破棄: ' : h.state === 'warn' ? '注意: ' : ''}{h.text}</span></li>)}
          </ol>
          {p.step === 0 && <p className="step-box">「再生」を押すと、フレームがたどる過程を 1 つずつ表示します。構成図の PC を選ぶと宛先を変更できます。</p>}
          {done && <p className={res.ok ? 'result ok' : 'result ng'}><b>{res.ok ? '通信成功' : '通信できない'}</b>PC-{src} から PC-{dst} へのフレームは{res.ok ? '届きました。' : '届きませんでした。上の一覧で「破棄」となった箇所が原因です。'}</p>}
        </div>
        <div className="sim-side">
          <Section title="設定ミスを再現する">
            <div className="chips">{PRESETS.map(([id, name, fn]) => <button key={id} type="button" className="chip" onClick={() => apply(fn)}>{name}</button>)}</div>
          </Section>
          <Section title="設定">
            <fieldset className="cfg">
              <legend>PC をつなぐアクセスポートの VLAN</legend>
              {PCS.map((k) => <label key={k}>PC-{k}<select value={cfg.pc[k]} onChange={(e) => setCfg({ ...cfg, pc: { ...cfg.pc, [k]: +e.target.value } })}>{VLANS.map((v) => <option key={v} value={v}>VLAN {v}</option>)}</select></label>)}
            </fieldset>
            <UplinkForm name="SW1" u={cfg.sw1} onChange={(u) => setCfg({ ...cfg, sw1: u })} />
            <UplinkForm name="SW2" u={cfg.sw2} onChange={(u) => setCfg({ ...cfg, sw2: u })} />
            <label className="check"><input type="checkbox" checked={cfg.routing} onChange={(e) => setCfg({ ...cfg, routing: e.target.checked })} />SW1 で VLAN 間ルーティングを有効にする</label>
          </Section>
        </div>
      </div>
      <Section title="メーカーによる用語の違い">
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>このシミュレーターの表記</th><th>Cisco IOS</th><th>Tagged / Untagged 方式の機器</th></tr></thead><tbody>
          <tr><td>アクセスポート</td><td>switchport mode access</td><td>その VLAN を Untagged に設定</td></tr>
          <tr><td>トランクポート</td><td>switchport mode trunk</td><td>通したい VLAN を Tagged に設定</td></tr>
          <tr><td>許可 VLAN</td><td>switchport trunk allowed vlan</td><td>Tagged にした VLAN の一覧がそのまま許可 VLAN</td></tr>
          <tr><td>ネイティブ VLAN</td><td>switchport trunk native vlan</td><td>そのポートで Untagged にした VLAN と PVID</td></tr>
        </tbody></table></div>
        <p className="fig-note">Tagged / Untagged 方式は、HPE Aruba (AOS-S) や多くの Web 管理型スイッチで使われます。「トランク」という語をリンクアグリゲーションの意味で使うメーカーもあるため、設定画面の用語は必ずマニュアルで確認してください。</p>
      </Section>
      <p className="fig-note">{NOTE} 対応範囲: スイッチ 2 台、PC 4 台、VLAN 10/20/30、802.1Q タグの付け外し、許可 VLAN、ネイティブ VLAN、SW1 での VLAN 間ルーティング。STP、音声 VLAN、プライベート VLAN などは対象外です。</p>
    </div>
  );
}
