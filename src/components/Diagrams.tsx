// 図解の定義。構成図はデータ (TopoSpec) で持ち、Topo が描画します。
// 新しい構成図は TOPOS に 1 件追加し、用語データの diagram にその ID を書くだけで表示されます。
import { Link } from 'react-router-dom';
import { Topo, type TopoSpec } from './Topo';
import { Seq } from './Seq';
import { SIMS } from '../data/sims';
import { toBin, ipToInt } from '../lib/ip';

const trunkNodes: TopoSpec['nodes'] = [
  { id: 'A', kind: 'pc', label: 'PC-A', sub: 'VLAN 10', x: 70, y: 46 }, { id: 'B', kind: 'pc', label: 'PC-B', sub: 'VLAN 20', x: 70, y: 150 },
  { id: 'SW1', kind: 'switch', label: 'SW1', x: 230, y: 98, term: 'l2-switch' }, { id: 'SW2', kind: 'switch', label: 'SW2', x: 410, y: 98, term: 'l2-switch' },
  { id: 'C', kind: 'pc', label: 'PC-C', sub: 'VLAN 10', x: 570, y: 46 }, { id: 'D', kind: 'pc', label: 'PC-D', sub: 'VLAN 20', x: 570, y: 150 },
];
const accessLinks: TopoSpec['links'] = [{ a: 'A', b: 'SW1' }, { a: 'B', b: 'SW1' }, { a: 'SW2', b: 'C' }, { a: 'SW2', b: 'D' }];

export const TOPOS: Record<string, TopoSpec> = {
  home: { w: 640, h: 216, caption: '一般家庭のネットワーク。光回線から ONU、ルーターを経て、有線と無線で端末がつながる。',
    nodes: [{ id: 'net', kind: 'cloud', label: 'インターネット', x: 60, y: 80 }, { id: 'onu', kind: 'onu', label: 'ONU', x: 180, y: 80, term: 'onu' }, { id: 'r', kind: 'router', label: 'ルーター', x: 310, y: 80, term: 'router' },
      { id: 'pc', kind: 'pc', label: 'PC', x: 570, y: 40 }, { id: 'ap', kind: 'ap', label: 'アクセスポイント', x: 440, y: 140, term: 'access-point' }, { id: 'ph', kind: 'phone', label: 'スマートフォン', x: 580, y: 140 }],
    links: [{ a: 'net', b: 'onu', kind: 'fiber' }, { a: 'onu', b: 'r' }, { a: 'r', b: 'pc' }, { a: 'r', b: 'ap' }, { a: 'ap', b: 'ph', kind: 'wireless' }] },
  office: { w: 640, h: 236, caption: '小規模オフィスのネットワーク。ファイアウォール、L3 スイッチ、フロアの L2 スイッチの 3 段構成。',
    nodes: [{ id: 'net', kind: 'cloud', label: 'インターネット', x: 60, y: 50 }, { id: 'fw', kind: 'firewall', label: 'ファイアウォール', x: 190, y: 50, term: 'firewall' }, { id: 'l3', kind: 'l3switch', label: 'L3 スイッチ', x: 330, y: 50, term: 'l3-switch' }, { id: 'sv', kind: 'server', label: 'サーバー', x: 480, y: 50 },
      { id: 's1', kind: 'switch', label: 'L2 スイッチ', x: 210, y: 160, term: 'l2-switch' }, { id: 's2', kind: 'switch', label: 'L2 スイッチ', x: 440, y: 160, term: 'l2-switch' }, { id: 'pc', kind: 'pc', label: 'PC', x: 70, y: 160 }, { id: 'ap', kind: 'ap', label: 'アクセスポイント', x: 575, y: 160, term: 'access-point' }],
    links: [{ a: 'net', b: 'fw' }, { a: 'fw', b: 'l3' }, { a: 'l3', b: 'sv' }, { a: 'l3', b: 's1', kind: 'trunk' }, { a: 'l3', b: 's2', kind: 'trunk' }, { a: 's1', b: 'pc' }, { a: 's2', b: 'ap', kind: 'power' }] },
  vlan: { w: 640, h: 240, caption: '1 台のスイッチを VLAN 10 と VLAN 20 に分けた図。同じ VLAN の PC どうしだけが直接通信できる。',
    zones: [{ x: 40, y: 112, w: 275, h: 122, label: 'VLAN 10 営業部' }, { x: 325, y: 112, w: 275, h: 122, label: 'VLAN 20 総務部' }],
    nodes: [{ id: 'sw', kind: 'switch', label: 'L2 スイッチ', x: 320, y: 40, term: 'l2-switch' }, { id: 'a', kind: 'pc', label: 'PC-A', x: 110, y: 170 }, { id: 'b', kind: 'pc', label: 'PC-B', x: 245, y: 170 }, { id: 'c', kind: 'pc', label: 'PC-C', x: 395, y: 170 }, { id: 'd', kind: 'pc', label: 'PC-D', x: 530, y: 170 }],
    links: [{ a: 'sw', b: 'a' }, { a: 'sw', b: 'b' }, { a: 'sw', b: 'c' }, { a: 'sw', b: 'd' }] },
  trunk: { w: 640, h: 214, caption: 'PC はアクセスポートに、スイッチ間はトランクポートで接続。トランクは VLAN 10 と 20 のフレームをタグで区別して運ぶ。',
    nodes: trunkNodes, links: [...accessLinks.map((l) => ({ ...l, label: 'アクセス' })), { a: 'SW1', b: 'SW2', kind: 'trunk', label: 'トランク (VLAN 10, 20 をタグ付きで)' }] },
  'q-trunk-miss': { w: 640, h: 214, caption: '問題用の構成図。SW1 側はトランク、SW2 側は VLAN 1 のアクセスポート。',
    nodes: trunkNodes, links: [...accessLinks.map((l) => ({ ...l, label: 'アクセス' })), { a: 'SW1', b: 'SW2', label: 'SW1 側: トランク / SW2 側: アクセス (VLAN 1)' }] },
  stp: { w: 640, h: 244, caption: '3 台のスイッチが輪になった構成。STP が SW-B と SW-C の間を止めて、ループを防いでいる。',
    nodes: [{ id: 'a', kind: 'switch', label: 'SW-A', sub: 'ルートブリッジ', x: 320, y: 44 }, { id: 'b', kind: 'switch', label: 'SW-B', x: 170, y: 170 }, { id: 'c', kind: 'switch', label: 'SW-C', x: 470, y: 170 }],
    links: [{ a: 'a', b: 'b' }, { a: 'a', b: 'c' }, { a: 'b', b: 'c', kind: 'blocked' }] },
  routing: { w: 640, h: 250, caption: 'PC からサーバーまで 2 つの経路がある構成。コストの合計が小さい R1→R2 の経路が選ばれる。',
    nodes: [{ id: 'pc', kind: 'pc', label: 'PC', x: 60, y: 70 }, { id: 'r1', kind: 'router', label: 'R1', x: 200, y: 70, term: 'router' }, { id: 'r2', kind: 'router', label: 'R2', x: 440, y: 70, term: 'router' }, { id: 'r3', kind: 'router', label: 'R3', x: 320, y: 180, term: 'router' }, { id: 'sv', kind: 'server', label: 'サーバー', x: 580, y: 70 }],
    links: [{ a: 'pc', b: 'r1', hot: true }, { a: 'r1', b: 'r2', label: 'コスト 10 (選ばれる経路)', hot: true }, { a: 'r1', b: 'r3', label: 'コスト 10' }, { a: 'r3', b: 'r2', label: 'コスト 10' }, { a: 'r2', b: 'sv', hot: true }] },
  redundancy: { w: 640, h: 258, caption: '出口のルーターを 2 台にした冗長構成。PC は仮想 IP をゲートウェイにするため、1 台が故障しても設定を変えずに通信を続けられる。',
    zones: [{ x: 290, y: 4, w: 150, h: 250, label: '仮想 IP 192.168.10.1' }],
    nodes: [{ id: 'pc', kind: 'pc', label: 'PC', x: 60, y: 120 }, { id: 'sw', kind: 'switch', label: 'L2 スイッチ', x: 190, y: 120, term: 'l2-switch' }, { id: 'r1', kind: 'router', label: 'ルーター 1', sub: 'マスター (稼働)', x: 365, y: 58, term: 'vrrp' }, { id: 'r2', kind: 'router', label: 'ルーター 2', sub: 'バックアップ (待機)', x: 365, y: 172, term: 'vrrp' }, { id: 'net', kind: 'cloud', label: 'インターネット', x: 560, y: 120 }],
    links: [{ a: 'pc', b: 'sw', hot: true }, { a: 'sw', b: 'r1', hot: true }, { a: 'sw', b: 'r2', kind: 'blocked' }, { a: 'r1', b: 'net', hot: true }, { a: 'r2', b: 'net', kind: 'blocked' }] },
  nat: { w: 640, h: 176, caption: 'ルーターが送信元アドレスをプライベートからグローバルへ書き換える。',
    zones: [{ x: 14, y: 6, w: 180, h: 164, label: '社内 (プライベート)' }, { x: 330, y: 6, w: 300, h: 164, label: 'インターネット (グローバル)' }],
    nodes: [{ id: 'pc', kind: 'pc', label: 'PC', sub: '192.168.1.10', x: 80, y: 76 }, { id: 'r', kind: 'router', label: 'ルーター', sub: 'アドレス変換', x: 262, y: 76, term: 'router' }, { id: 'net', kind: 'cloud', label: '', x: 420, y: 76 }, { id: 'sv', kind: 'server', label: 'Web サーバー', sub: '203.0.113.80', x: 560, y: 76 }],
    links: [{ a: 'pc', b: 'r', label: '送信元 192.168.1.10' }, { a: 'r', b: 'net', label: '送信元 198.51.100.5' }, { a: 'net', b: 'sv' }] },
  dmz: { w: 640, h: 270, caption: 'ファイアウォールで社内 LAN と DMZ を分けた構成。公開サーバーが侵害されても、社内には直接入れない。',
    zones: [{ x: 300, y: 6, w: 326, h: 124, label: '社内 LAN' }, { x: 116, y: 140, w: 200, h: 124, label: 'DMZ (公開区画)' }],
    nodes: [{ id: 'net', kind: 'cloud', label: 'インターネット', x: 60, y: 66 }, { id: 'fw', kind: 'firewall', label: 'ファイアウォール', x: 216, y: 66, term: 'firewall' }, { id: 'sw', kind: 'switch', label: 'L2 スイッチ', x: 390, y: 66, term: 'l2-switch' }, { id: 'pc', kind: 'pc', label: '社内 PC', x: 550, y: 66 }, { id: 'web', kind: 'server', label: '公開サーバー', x: 216, y: 196 }],
    links: [{ a: 'net', b: 'fw' }, { a: 'fw', b: 'sw' }, { a: 'sw', b: 'pc' }, { a: 'fw', b: 'web' }] },
  vpn: { w: 640, h: 186, caption: '本社と支社のルーターどうしを、インターネット上の暗号化トンネルで結ぶサイト間 VPN。',
    zones: [{ x: 8, y: 14, w: 214, h: 166, label: '本社 192.168.10.0/24' }, { x: 418, y: 14, w: 214, h: 166, label: '支社 192.168.20.0/24' }],
    nodes: [{ id: 'a', kind: 'pc', label: 'PC', x: 56, y: 92 }, { id: 'ra', kind: 'router', label: 'ルーター', x: 168, y: 92, term: 'router' }, { id: 'net', kind: 'cloud', label: 'インターネット', x: 320, y: 92 }, { id: 'rb', kind: 'router', label: 'ルーター', x: 472, y: 92, term: 'router' }, { id: 'b', kind: 'server', label: 'サーバー', x: 584, y: 92 }],
    links: [{ a: 'a', b: 'ra' }, { a: 'ra', b: 'rb', kind: 'vpn' }, { a: 'rb', b: 'b' }] },
  wifi: { w: 640, h: 236, caption: 'PoE スイッチから給電されたアクセスポイントに、複数の端末が電波で接続している。',
    nodes: [{ id: 'sw', kind: 'switch', label: 'PoE スイッチ', x: 80, y: 110, term: 'poe-switch' }, { id: 'ap', kind: 'ap', label: 'アクセスポイント', x: 270, y: 110, term: 'access-point' }, { id: 'p1', kind: 'phone', label: 'スマートフォン', x: 470, y: 36 }, { id: 'pc', kind: 'pc', label: 'ノート PC', x: 560, y: 110 }, { id: 'p2', kind: 'phone', label: 'ハンディターミナル', x: 470, y: 176 }],
    links: [{ a: 'sw', b: 'ap', kind: 'power' }, { a: 'ap', b: 'p1', kind: 'wireless' }, { a: 'ap', b: 'pc', kind: 'wireless' }, { a: 'ap', b: 'p2', kind: 'wireless' }] },
  spine: { w: 640, h: 232, caption: 'Spine-Leaf 構成。すべての Leaf がすべての Spine につながり、どのサーバー間も同じ段数で届く。',
    nodes: [{ id: 's1', kind: 'l3switch', label: 'Spine 1', x: 220, y: 40 }, { id: 's2', kind: 'l3switch', label: 'Spine 2', x: 420, y: 40 },
      ...[100, 250, 390, 540].map((x, i) => ({ id: `l${i}`, kind: 'switch' as const, label: `Leaf ${i + 1}`, x, y: 166 }))],
    links: [0, 1, 2, 3].flatMap((i) => [{ a: 's1', b: `l${i}` }, { a: 's2', b: `l${i}` }]) },
  'q-path': { w: 640, h: 180, caption: '問題用の構成図。PC は VLAN 10、サーバーは VLAN 20 にあり、L3 スイッチが中継する。',
    nodes: [{ id: 'pc', kind: 'pc', label: 'PC', sub: '192.168.10.5 / VLAN 10', x: 80, y: 80 }, { id: 'sw', kind: 'switch', label: 'L2 スイッチ', x: 240, y: 80 }, { id: 'l3', kind: 'l3switch', label: 'L3 スイッチ', sub: '.10.1 と .20.1 を持つ', x: 400, y: 80 }, { id: 'sv', kind: 'server', label: 'サーバー', sub: '192.168.20.8 / VLAN 20', x: 560, y: 80 }],
    links: [{ a: 'pc', b: 'sw' }, { a: 'sw', b: 'l3', kind: 'trunk' }, { a: 'l3', b: 'sv' }] },
};

const SEQS: Record<string, [string, string]> = { dora: ['dhcp', 'ok'], arp: ['arp', 'first'], handshake: ['tcp', 'hs'] };

const OSI: [number, string, string, [string, string][]][] = [
  [7, 'アプリケーション層', 'データ', [['HTTP', 'http'], ['DNS', 'dns'], ['DHCP', 'dhcp'], ['SSH', 'ssh']]],
  [6, 'プレゼンテーション層', 'データ', [['TLS (暗号化)', 'tls']]],
  [5, 'セッション層', 'データ', []],
  [4, 'トランスポート層', 'セグメント', [['TCP', 'tcp'], ['UDP', 'udp'], ['ポート番号', 'port-number']]],
  [3, 'ネットワーク層', 'パケット', [['IP アドレス', 'ip-address'], ['ルーター', 'router'], ['ICMP', 'icmp']]],
  [2, 'データリンク層', 'フレーム', [['MAC アドレス', 'mac-address'], ['L2 スイッチ', 'l2-switch'], ['VLAN', 'vlan']]],
  [1, '物理層', 'ビット', [['LAN ケーブル', 'lan-cable'], ['光ファイバー', 'optical-fiber'], ['電波', 'wifi']]],
];

export function BitView({ ip, prefix }: { ip: string; prefix: number }) {
  const n = ipToInt(ip);
  if (n === null) return null;
  const bits = toBin(n).replace(/\./g, '');
  const octets = ip.split('.');
  return (
    <div className="bits" role="img" aria-label={`${ip}/${prefix} のビット構造。先頭 ${prefix} ビットがネットワーク部、残り ${32 - prefix} ビットがホスト部。`}>
      <div className="bits-row">
        {[0, 1, 2, 3].map((o) => (
          <div className="octet" key={o}>
            <div className="octet-dec">{octets[o]}</div>
            <div className="octet-bits">{bits.slice(o * 8, o * 8 + 8).split('').map((b, i) => <span key={i} className={o * 8 + i < prefix ? 'bit net' : 'bit host'}>{b}</span>)}</div>
          </div>
        ))}
      </div>
      <div className="bits-key"><span><i className="bit net">1</i> ネットワーク部 {prefix} ビット (下線あり)</span><span><i className="bit host">0</i> ホスト部 {32 - prefix} ビット</span></div>
    </div>
  );
}

const PINS_B = ['白橙', '橙', '白緑', '青', '白青', '緑', '白茶', '茶'];
const PINS_A = ['白緑', '緑', '白橙', '青', '白青', '橙', '白茶', '茶'];
const PIN_COLOR: Record<string, string> = { 橙: '#e07b1a', 緑: '#2e9a55', 青: '#2f6fd6', 茶: '#8a5a3c' };
export function Rj45() {
  const row = (name: string, pins: string[], y: number) => (
    <g transform={`translate(0 ${y})`}>
      <text x="0" y="30" className="node-label" textAnchor="start">{name}</text>
      {pins.map((p, i) => {
        const base = PIN_COLOR[p.replace('白', '')], striped = p.startsWith('白');
        return (
          <g key={i} transform={`translate(${86 + i * 68} 0)`}>
            <rect width="58" height="34" rx="5" fill={striped ? 'var(--surface)' : base} stroke={base} strokeWidth="2" />
            {striped && <path d="M10 34L30 0M30 34L50 0" stroke={base} strokeWidth="5" />}
            <text x="29" y="52" textAnchor="middle" className="node-sub">{i + 1}: {p}</text>
          </g>
        );
      })}
    </g>
  );
  return (
    <svg viewBox="0 0 640 150" className="diagram" role="img" aria-label="RJ45 の結線規格 T568A と T568B のピン配列">
      {row('T568A', PINS_A, 6)}{row('T568B', PINS_B, 80)}
    </svg>
  );
}

function Channels() {
  const x = (ch: number) => 40 + ch * 42;
  return (
    <svg viewBox="0 0 640 190" className="diagram" role="img" aria-label="2.4GHz 帯のチャネル配置。1、6、11 チャネルだけが互いに重ならない。">
      {Array.from({ length: 13 }, (_, i) => i + 1).map((ch) => {
        const key = ch === 1 || ch === 6 || ch === 11;
        return (
          <g key={ch} className={key ? 'ch key' : 'ch'}>
            <path d={`M${x(ch) - 92} 140Q${x(ch)} ${key ? -40 : 20} ${x(ch) + 92} 140`} />
            <text x={x(ch)} y="160" textAnchor="middle" className="node-sub">{ch}</text>
          </g>
        );
      })}
      <line x1="20" y1="140" x2="620" y2="140" className="lifeline" />
      <text x="320" y="182" textAnchor="middle" className="legend-text">チャネル番号 (太線の 1・6・11 は互いに重ならない。細線は隣と重なる)</text>
    </svg>
  );
}

function Fiber() {
  const one = (cx: number, core: number, name: string, a: string, b: string) => (
    <g>
      <circle cx={cx} cy="74" r="56" className="clad" /><circle cx={cx} cy="74" r={core} className="core" />
      <text x={cx} y="150" textAnchor="middle" className="node-label">{name}</text>
      <text x={cx} y="166" textAnchor="middle" className="node-sub">{a}</text>
      <text x={cx} y="181" textAnchor="middle" className="node-sub">{b}</text>
    </g>
  );
  return (
    <svg viewBox="0 0 640 190" className="diagram" role="img" aria-label="シングルモードとマルチモードの光ファイバー断面の比較。芯の太さが大きく異なる。">
      {one(170, 4, 'シングルモード', '芯 約 9μm / 長距離 (数 km〜)', '外径はどちらも 125μm')}
      {one(470, 22, 'マルチモード', '芯 50μm / 短距離 (〜数百 m)', '光が複数の道筋で進む')}
    </svg>
  );
}

function Bars({ rows, unit, max, note }: { rows: [string, number, string?][]; unit: string; max: number; note: string }) {
  return (
    <div className="bars" role="img" aria-label={note}>
      {rows.map(([name, v, cls]) => (
        <div className="bar-row" key={name}>
          <span className="bar-name">{name}</span>
          <span className="bar-track"><span className={`bar-fill ${cls ?? ''}`} style={{ width: `${Math.max(2, (v / max) * 100)}%` }} /></span>
          <span className="bar-val">{v ? `${v} ${unit}` : '届かず'}</span>
        </div>
      ))}
      <p className="fig-note">{note}</p>
    </div>
  );
}

function Encap() {
  return (
    <div className="encap" role="img" aria-label="データが TCP ヘッダー、IP ヘッダー、Ethernet ヘッダーの順に包まれてフレームになる様子">
      {[['第 7 層 データ', ['データ']], ['第 4 層 セグメント', ['TCP ヘッダー', 'データ']], ['第 3 層 パケット', ['IP ヘッダー', 'TCP ヘッダー', 'データ']], ['第 2 層 フレーム', ['宛先 MAC', '送信元 MAC', '802.1Q タグ (トランクのみ)', 'タイプ', 'IP ヘッダー', 'TCP ヘッダー', 'データ', 'FCS']]].map(([name, parts]) => (
        <div className="encap-row" key={name as string}>
          <span className="encap-name">{name}</span>
          <span className="encap-parts">{(parts as string[]).map((p) => <span key={p} className={p === 'データ' ? 'part data' : p.includes('802.1Q') ? 'part tag' : 'part'}>{p}</span>)}</span>
        </div>
      ))}
      <p className="fig-note">下の層へ渡すたびにヘッダーが外側に付きます。受信側は逆の順に外していきます。</p>
    </div>
  );
}

export function hasDiagram(id?: string) {
  return !!id && (id in TOPOS || id in SEQS || ['osi', 'ipv4bits', 'encap', 'channels', 'rj45', 'fiber', 'poe', 'metrics'].includes(id));
}

export function Diagram({ id }: { id: string }) {
  if (TOPOS[id]) return <figure className="fig"><Topo spec={TOPOS[id]} /><figcaption>{TOPOS[id].caption}{TOPOS[id].nodes.some((n) => n.term) && ' 機器を選ぶと解説を開きます。'}</figcaption></figure>;
  if (SEQS[id]) {
    const sc = SIMS.find((s) => s.id === SEQS[id][0])!.scenarios.find((s) => s.id === SEQS[id][1])!;
    return <figure className="fig"><Seq actors={sc.actors} steps={sc.steps} /><figcaption>{sc.summary} <Link to={`/sims/${SEQS[id][0]}`}>シミュレーターで 1 ステップずつ確認する</Link></figcaption></figure>;
  }
  switch (id) {
    case 'osi': return (
      <figure className="fig"><div className="osi">
        {OSI.map(([n, name, pdu, ex]) => (
          <div className="osi-row" key={n}>
            <span className="osi-n">L{n}</span><span className="osi-name">{name}</span><span className="osi-pdu">{pdu}</span>
            <span className="osi-ex">{ex.map(([label, tid]) => <Link key={tid} to={`/terms/${tid}`}>{label}</Link>)}</span>
          </div>
        ))}
      </div><figcaption>OSI 参照モデルの 7 階層と、各層のデータの呼び名、代表的な技術。送信時は上から下へ、受信時は下から上へ処理されます。</figcaption></figure>);
    case 'ipv4bits': return <figure className="fig"><BitView ip="192.168.1.10" prefix={24} /><figcaption>192.168.1.10/24 のビット構造。先頭 24 ビットがネットワークを、残り 8 ビットがその中の機器を表します。</figcaption></figure>;
    case 'encap': return <figure className="fig"><Encap /></figure>;
    case 'channels': return <figure className="fig"><Channels /></figure>;
    case 'rj45': return <figure className="fig"><Rj45 /><figcaption>コネクターの爪を下にして、左から 1〜8 番。両端が同じ規格ならストレートケーブルです。国内では T568B が多く使われます。</figcaption></figure>;
    case 'fiber': return <figure className="fig"><Fiber /></figure>;
    case 'poe': return <figure className="fig"><Bars unit="W" max={90} note="濃い棒は給電側 (スイッチ) の最大出力、淡い棒は受電側 (機器) で使える電力。差はケーブルで失われる分です。"
      rows={[['PoE 給電', 15.4], ['PoE 受電', 12.95, 'soft'], ['PoE+ 給電', 30], ['PoE+ 受電', 25.5, 'soft'], ['PoE++ T3 給電', 60], ['PoE++ T3 受電', 51, 'soft'], ['PoE++ T4 給電', 90], ['PoE++ T4 受電', 71.3, 'soft']]} /></figure>;
    case 'metrics': return (
      <figure className="fig">
        <Bars unit="Mbps" max={1000} note="帯域幅は回線の上限、スループットは実際に流れた量 (数値は説明用の例)。" rows={[['帯域幅', 1000], ['スループット', 620, 'soft']]} />
        <Bars unit="ms" max={60} note="8 回の ping の例。棒の長さの平均がレイテンシ、長さのばらつきがジッター、届かなかった 6 回目がパケットロスです。"
          rows={[['1 回目', 20], ['2 回目', 22], ['3 回目', 21], ['4 回目', 48], ['5 回目', 20], ['6 回目', 0], ['7 回目', 23], ['8 回目', 21]]} />
      </figure>);
  }
  return null;
}
