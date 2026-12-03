import { useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PORTS } from '../data/ports';
import { compressIPv6, convertBase, expandIPv6, formatDuration, intToIp, ipToInt, maskFromPrefix, parseCidr, parseMac, subnet, toBin, transferSeconds } from '../lib/ip';
import { norm } from '../lib/search';
import { BitView, Rj45 } from '../components/Diagrams';
import { CopyButton, Empty, PageHead, Section, Tabs } from '../components/ui';

type Tab = 'subnet' | 'base' | 'time' | 'poe' | 'port' | 'rj45' | 'mac' | 'ipv6';
const TABS: [Tab, string][] = [['subnet', 'サブネット計算'], ['port', 'ポート番号検索'], ['poe', 'PoE 電力予算'], ['time', '転送時間'], ['base', '2・10・16 進数'], ['mac', 'MAC アドレス'], ['ipv6', 'IPv6 省略・展開'], ['rj45', 'RJ45 結線']];

const Out = ({ label, value }: { label: string; value: string }) => <div className="out"><dt>{label}</dt><dd><code>{value}</code><CopyButton text={value} /></dd></div>;

function SubnetTool() {
  const [v, setV] = useState('192.168.10.130/26');
  const p = parseCidr(v);
  const s = p ? subnet(p.ip, p.prefix) : null;
  const net = s ? ipToInt(s.network)! : 0;
  return (
    <>
      <label className="field">IP アドレスとプレフィックス (または サブネットマスク)<input value={v} onChange={(e) => setV(e.target.value)} inputMode="text" spellCheck={false} aria-describedby="subnet-help" /></label>
      <p id="subnet-help" className="fig-note">例: 192.168.10.130/26、または 192.168.10.130 255.255.255.192</p>
      {!s ? <Empty>IP アドレスを「192.168.1.10/24」の形式で入力してください。各数字は 0〜255、プレフィックスは 0〜32 です。</Empty> : (
        <>
          <dl className="outs">
            <Out label="ネットワークアドレス" value={`${s.network}/${s.prefix}`} />
            <Out label="サブネットマスク" value={s.mask} />
            <Out label="ブロードキャストアドレス" value={s.broadcast ?? 'なし'} />
            <Out label="割り当てできる範囲" value={s.first === s.last ? s.first : `${s.first} 〜 ${s.last}`} />
            <Out label="割り当てできる数" value={s.usable.toLocaleString()} />
            <Out label="ワイルドカードマスク" value={s.wildcard} />
          </dl>
          <p className="fig-note">{s.note} アドレスの種類: {s.kind}</p>
          <Section title="計算の過程">
            <BitView ip={s.ip} prefix={s.prefix} />
            <div className="tbl-wrap"><table className="tbl mono"><tbody>
              <tr><th>IP アドレス</th><td>{s.ipBin}</td><td>{s.ip}</td></tr>
              <tr><th>サブネットマスク</th><td>{s.maskBin}</td><td>{s.mask}</td></tr>
              <tr><th>AND (両方 1 の桁だけ 1)</th><td>{toBin(net)}</td><td>{s.network}</td></tr>
            </tbody></table></div>
            <ol className="list">
              <li>/{s.prefix} は、先頭 {s.prefix} ビットがネットワーク部、残り {32 - s.prefix} ビットがホスト部という意味です。</li>
              <li>IP アドレスとマスクを桁ごとに AND すると、ホスト部がすべて 0 になり、ネットワークアドレス {s.network} が求まります。</li>
              <li>ホスト部をすべて 1 にしたものが、範囲の最後のアドレス {intToIp((net | (~maskFromPrefix(s.prefix) >>> 0)) >>> 0)} です。</li>
              <li>アドレスの総数は 2 の {32 - s.prefix} 乗 = {s.total.toLocaleString()} 個です。</li>
            </ol>
          </Section>
        </>
      )}
      <Section title="CIDR とサブネットマスクの対応表">
        <div className="tbl-wrap"><table className="tbl mono"><thead><tr><th>CIDR</th><th>サブネットマスク</th><th>割り当てできる数</th></tr></thead><tbody>
          {[8, 16, 20, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32].map((n) => { const x = subnet('10.0.0.0', n)!; return <tr key={n}><td>/{n}</td><td>{x.mask}</td><td>{x.usable.toLocaleString()}{n >= 31 ? ' (特殊)' : ''}</td></tr>; })}
        </tbody></table></div>
      </Section>
    </>
  );
}

function BaseTool() {
  const [v, setV] = useState('192');
  const [base, setBase] = useState<2 | 10 | 16>(10);
  const r = convertBase(v, base);
  const small = r && r.bin.length <= 8 ? r.bin.padStart(8, '0') : null;
  return (
    <>
      <div className="filters">
        <label>入力値<input value={v} onChange={(e) => setV(e.target.value)} spellCheck={false} /></label>
        <label>入力の種類<select value={base} onChange={(e) => setBase(+e.target.value as 2 | 10 | 16)}><option value={10}>10 進数</option><option value={2}>2 進数</option><option value={16}>16 進数</option></select></label>
      </div>
      {!r ? <Empty>{base === 2 ? '0 と 1 だけ' : base === 10 ? '0〜9 の数字だけ' : '0〜9 と A〜F だけ'}で入力してください。</Empty> : (
        <>
          <dl className="outs"><Out label="2 進数" value={r.bin} /><Out label="10 進数" value={r.dec} /><Out label="16 進数" value={r.hex} /></dl>
          {small && (
            <Section title="仕組み (8 ビットの場合)">
              <div className="weights" role="img" aria-label={`2 進数 ${small} の各桁の重み`}>{small.split('').map((b, i) => <div key={i} className={b === '1' ? 'w on' : 'w'}><small>{2 ** (7 - i)}</small><b>{b}</b></div>)}</div>
              <p className="fig-note">1 が立っている桁の重みを足すと 10 進数になります: {small.split('').map((b, i) => (b === '1' ? 2 ** (7 - i) : 0)).filter(Boolean).join(' + ') || '0'} = {r.dec}。16 進数は 4 ビットずつ区切って 1 文字にしたものです。</p>
            </Section>
          )}
        </>
      )}
    </>
  );
}

function TimeTool() {
  const [size, setSize] = useState(10), [su, setSu] = useState(1e9), [speed, setSpeed] = useState(100), [pu, setPu] = useState(1e6), [eff, setEff] = useState(80);
  const sec = transferSeconds(size * su, speed * pu, eff / 100);
  return (
    <>
      <div className="filters">
        <label>ファイルサイズ<input type="number" min="0" value={size} onChange={(e) => setSize(+e.target.value)} /></label>
        <label>単位<select value={su} onChange={(e) => setSu(+e.target.value)}><option value={1e6}>MB</option><option value={1e9}>GB</option><option value={1e12}>TB</option></select></label>
        <label>回線速度<input type="number" min="0" value={speed} onChange={(e) => setSpeed(+e.target.value)} /></label>
        <label>単位<select value={pu} onChange={(e) => setPu(+e.target.value)}><option value={1e6}>Mbps</option><option value={1e9}>Gbps</option></select></label>
        <label>実効率 (%)<input type="number" min="1" max="100" value={eff} onChange={(e) => setEff(+e.target.value)} /></label>
      </div>
      <dl className="outs"><Out label="転送にかかる時間 (目安)" value={formatDuration(sec)} /><Out label="1 秒あたりの転送量" value={`${((speed * pu * eff) / 100 / 8 / 1e6).toLocaleString(undefined, { maximumFractionDigits: 1 })} MB/秒`} /></dl>
      <Section title="計算の過程">
        <ol className="list">
          <li>サイズをビットに直す: {size} {su === 1e6 ? 'MB' : su === 1e9 ? 'GB' : 'TB'} × 8 = {(size * su * 8).toLocaleString()} ビット (1 バイト = 8 ビット)。</li>
          <li>実際に出る速度を見積もる: {speed} {pu === 1e6 ? 'Mbps' : 'Gbps'} × {eff}% = {((speed * pu * eff) / 100 / 1e6).toLocaleString()} Mbps。</li>
          <li>ビット数 ÷ 速度 = {isFinite(sec) ? Math.round(sec).toLocaleString() : '—'} 秒。</li>
        </ol>
        <p className="fig-note">回線速度の単位はビット (Mbps)、ファイルサイズの単位はバイト (MB) で、8 倍の差があります。実効率は、ヘッダーの分や混雑による低下を見込む値です。ここでは 1 GB = 10 億バイトで計算しています。</p>
      </Section>
    </>
  );
}

const POE_CLASS: [string, number][] = [['PoE (802.3af) 15.4W', 15.4], ['PoE+ (802.3at) 30W', 30], ['PoE++ Type 3 (802.3bt) 60W', 60], ['PoE++ Type 4 (802.3bt) 90W', 90]];
function PoeTool() {
  const [budget, setBudget] = useState(370);
  const [rows, setRows] = useState([{ name: 'アクセスポイント', w: 30, n: 8 }, { name: 'IP 電話', w: 15.4, n: 6 }, { name: 'ネットワークカメラ', w: 15.4, n: 4 }]);
  const total = rows.reduce((a, r) => a + r.w * r.n, 0);
  const over = total > budget;
  const upd = (i: number, p: Partial<(typeof rows)[0]>) => setRows(rows.map((r, j) => (j === i ? { ...r, ...p } : r)));
  return (
    <>
      <label className="field">スイッチの電力予算 (W)<input type="number" min="0" value={budget} onChange={(e) => setBudget(+e.target.value)} /></label>
      <div className="tbl-wrap"><table className="tbl"><thead><tr><th>機器</th><th>規格 (1 ポートの最大)</th><th>台数</th><th>小計</th><th><span className="sr">操作</span></th></tr></thead><tbody>
        {rows.map((r, i) => (
          <tr key={i}>
            <td><input value={r.name} aria-label="機器名" onChange={(e) => upd(i, { name: e.target.value })} /></td>
            <td><select value={r.w} aria-label="規格" onChange={(e) => upd(i, { w: +e.target.value })}>{POE_CLASS.map(([n, w]) => <option key={w} value={w}>{n}</option>)}</select></td>
            <td><input type="number" min="0" value={r.n} aria-label="台数" className="num" onChange={(e) => upd(i, { n: Math.max(0, +e.target.value) })} /></td>
            <td>{(r.w * r.n).toFixed(1)} W</td>
            <td><button type="button" className="btn small" onClick={() => setRows(rows.filter((_, j) => j !== i))}>削除</button></td>
          </tr>
        ))}
      </tbody></table></div>
      <button type="button" className="btn" onClick={() => setRows([...rows, { name: '機器', w: 15.4, n: 1 }])}>機器を追加</button>
      <div className="budget" role="img" aria-label={`必要電力 ${total.toFixed(1)} ワット、電力予算 ${budget} ワット`}>
        <div className="budget-bar"><span className={over ? 'over' : ''} style={{ width: `${Math.min(100, budget ? (total / budget) * 100 : 100)}%` }} /></div>
        <p className={over ? 'result ng' : 'result ok'}><b>{over ? '電力不足' : '給電可能'}</b>必要 {total.toFixed(1)} W / 予算 {budget} W。{over ? `${(total - budget).toFixed(1)} W 不足しています。優先度の低いポートから給電が止まります。` : `余裕は ${(budget - total).toFixed(1)} W です。`}</p>
      </div>
      <Section title="仕組み">
        <ol className="list">
          <li>スイッチには、1 ポートあたりの最大出力とは別に、装置全体で給電できる合計 (電力予算) があります。</li>
          <li>ここでは、各機器が規格の最大電力を要求すると仮定した安全側の見積もりをしています。実際の消費はこれより小さいことが多く、LLDP で細かく調整する機器もあります。</li>
          <li>受電機器の仕様書に「PoE+ 必須」などの記載があれば、スイッチ側のポートがその規格に対応しているかも確認します。</li>
        </ol>
        <p><Link to="/terms/poe">PoE の解説を読む</Link></p>
      </Section>
    </>
  );
}

function PortTool() {
  const [q, setQ] = useState('');
  const n = norm(q);
  const list = PORTS.filter((p) => !n || String(p.port) === q.trim() || norm(p.name + p.desc).includes(n));
  return (
    <>
      <label className="field">ポート番号またはサービス名<input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="例: 443、SSH、メール" /></label>
      <p className="count" aria-live="polite">{list.length} 件</p>
      {list.length ? (
        <div className="tbl-wrap"><table className="tbl"><thead><tr><th>番号</th><th>種別</th><th>サービス</th><th>用途</th></tr></thead><tbody>
          {list.map((p) => <tr key={p.port + p.name}><td><b>{p.port}</b></td><td>{p.proto}</td><td>{p.term ? <Link to={`/terms/${p.term}`}>{p.name}</Link> : p.name}</td><td>{p.desc}</td></tr>)}
        </tbody></table></div>
      ) : <Empty>一致するポートがありません。主要な {PORTS.length} 件を収録しています。</Empty>}
    </>
  );
}

function MacTool() {
  const [v, setV] = useState('00-00-5E-00-53-1E');
  const m = parseMac(v);
  return (
    <>
      <label className="field">MAC アドレス (区切り文字は自由)<input value={v} onChange={(e) => setV(e.target.value)} spellCheck={false} /></label>
      {!m ? <Empty>16 進数 12 桁で入力してください。例: 00:00:5e:00:53:1e</Empty> : (
        <>
          <dl className="outs"><Out label="コロン区切り (Linux など)" value={m.colon} /><Out label="ハイフン区切り (Windows)" value={m.hyphen} /><Out label="ドット区切り (Cisco)" value={m.dot} /><Out label="区切りなし" value={m.plain} /></dl>
          <Section title="アドレスの読み方">
            <dl className="facts">
              <dt>前半 24 ビット</dt><dd>{m.oui} — {m.local ? '下記のとおりローカル管理アドレスのため、製造者を表しません。' : '製造者を表す番号 (OUI)。'}</dd>
              <dt>種類</dt><dd>{m.group ? 'グループ宛て (マルチキャストまたはブロードキャスト)' : '個別の 1 台を指すアドレス (ユニキャスト)'}</dd>
              <dt>管理</dt><dd>{m.local ? 'ローカル管理 (仮想マシンや、スマートフォンのランダム化アドレスなど)' : 'グローバル管理 (製造者が割り当てたアドレス)'}</dd>
            </dl>
            <p className="fig-note">先頭 1 バイトの最下位ビットが 1 ならグループ宛て、下から 2 番目のビットが 1 ならローカル管理です。</p>
          </Section>
        </>
      )}
    </>
  );
}

function Ipv6Tool() {
  const [v, setV] = useState('2001:0db8:0000:0000:0000:ff00:0042:8329');
  const full = expandIPv6(v), short = compressIPv6(v);
  return (
    <>
      <label className="field">IPv6 アドレス<input value={v} onChange={(e) => setV(e.target.value)} spellCheck={false} /></label>
      {!full || !short ? <Empty>IPv6 アドレスとして読み取れません。16 進数 4 桁までのグループを「:」で区切り、「::」は 1 回だけ使えます。IPv4 を埋め込んだ表記 (::ffff:192.0.2.1 など) には対応していません。</Empty> : (
        <>
          <dl className="outs"><Out label="省略形" value={short} /><Out label="展開形 (省略なし)" value={full} /></dl>
          <Section title="省略のルール">
            <ol className="list">
              <li>各グループの先頭の 0 は省略できます (0db8 → db8、0000 → 0)。</li>
              <li>0 だけのグループが 2 つ以上続く部分は、1 か所だけ「::」にまとめられます。</li>
              <li>候補が複数あれば、最も長い部分を省略します。同じ長さなら最初の部分です。</li>
              <li>英字は小文字で書きます。</li>
            </ol>
            <p className="fig-note">RFC 5952 の推奨表記に従っています。</p>
          </Section>
        </>
      )}
    </>
  );
}

export default function Tools() {
  const [sp, setSp] = useSearchParams();
  const tab = (TABS.find(([t]) => t === sp.get('tab'))?.[0] ?? 'subnet') as Tab;
  return (
    <div className="page">
      <PageHead title="実務支援ツール" lead="結果だけでなく、計算の過程も確認できます。入力した値はどこにも送信されません。" />
      <Tabs label="ツールの種類" value={tab} onChange={(t) => setSp({ tab: t }, { replace: true })} options={TABS} />
      <div className="tool">
        {tab === 'subnet' && <SubnetTool />}{tab === 'base' && <BaseTool />}{tab === 'time' && <TimeTool />}{tab === 'poe' && <PoeTool />}
        {tab === 'port' && <PortTool />}{tab === 'mac' && <MacTool />}{tab === 'ipv6' && <Ipv6Tool />}
        {tab === 'rj45' && (
          <>
            <Rj45 />
            <div className="tbl-wrap"><table className="tbl"><thead><tr><th>ケーブル</th><th>両端の結線</th><th>用途</th></tr></thead><tbody>
              <tr><td>ストレート</td><td>両端とも同じ (B-B が一般的)</td><td>現在のほぼすべての接続</td></tr>
              <tr><td>クロス</td><td>片側 A、片側 B</td><td>古い機器どうしの直結。現在の機器は自動判別 (Auto MDI/MDI-X) するため、ほぼ不要</td></tr>
            </tbody></table></div>
            <p className="fig-note">1000BASE-T は 8 本すべてを使います。1 本でも不良があると 100Mbps でリンクしたり、リンクしなかったりします。<Link to="/terms/rj45">RJ45 の解説を読む</Link></p>
          </>
        )}
      </div>
    </div>
  );
}
