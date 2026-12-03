// 構成図を「ノードとリンクのデータ」から描く共通部品。
// 線の種類は色だけでなく線種でも区別し、凡例を自動で付けます。
import { useNavigate } from 'react-router-dom';
import { glyph, type IconKind } from './Icons';

export type LinkKind = 'eth' | 'trunk' | 'fiber' | 'wireless' | 'vpn' | 'blocked' | 'power';
export interface TNode { id: string; kind: IconKind; label: string; sub?: string; x: number; y: number; term?: string }
export interface TLink { a: string; b: string; kind?: LinkKind; label?: string; hot?: boolean }
export interface TZone { x: number; y: number; w: number; h: number; label: string }
export interface TopoSpec { w: number; h: number; nodes: TNode[]; links: TLink[]; zones?: TZone[]; caption: string }

const LINK: Record<LinkKind, { name: string; dash?: string; width: number }> = {
  eth: { name: 'LAN ケーブル', width: 1.8 },
  trunk: { name: 'トランク (複数 VLAN)', width: 5 },
  fiber: { name: '光ファイバー', dash: '10 4', width: 1.8 },
  wireless: { name: '無線', dash: '2 5', width: 2.2 },
  vpn: { name: 'VPN トンネル', dash: '12 4 2 4', width: 2.2 },
  blocked: { name: 'ブロック中 (待機)', dash: '5 5', width: 1.8 },
  power: { name: '電力 + データ (PoE)', width: 3.4 },
};

export function Topo({ spec, path, onNode }: { spec: TopoSpec; path?: string[]; onNode?: (id: string) => void }) {
  const nav = useNavigate();
  const pos = Object.fromEntries(spec.nodes.map((n) => [n.id, n]));
  const kinds = [...new Set(spec.links.map((l) => l.kind ?? 'eth'))];
  const onPath = (a: string, b: string) => !!path && path.some((p, i) => (p === a && path[i + 1] === b) || (p === b && path[i + 1] === a));
  const legendY = spec.h + 6;
  return (
    <svg viewBox={`0 0 ${spec.w} ${spec.h + 30}`} className="diagram" role="img" aria-label={spec.caption}>
      {spec.zones?.map((z) => (
        <g key={z.label}>
          <rect x={z.x} y={z.y} width={z.w} height={z.h} rx="10" className="zone" />
          <text x={z.x + 10} y={z.y + 17} className="zone-label">{z.label}</text>
        </g>
      ))}
      {spec.links.map((l, i) => {
        const a = pos[l.a], b = pos[l.b], k = LINK[l.kind ?? 'eth'];
        const hot = l.hot || onPath(l.a, l.b);
        const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
        return (
          <g key={i} className={hot ? 'link hot' : 'link'}>
            <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} strokeWidth={k.width + (hot ? 1.5 : 0)} strokeDasharray={k.dash} />
            {l.kind === 'trunk' && <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} className="trunk-core" strokeWidth={1.6} />}
            {l.kind === 'blocked' && <path d={`M${mx - 6} ${my - 6}l12 12M${mx + 6} ${my - 6}l-12 12`} className="blocked-x" />}
            {l.label && <text x={mx} y={my - 8} textAnchor="middle" className="link-label">{l.label}</text>}
          </g>
        );
      })}
      {spec.nodes.map((n) => {
        const click = onNode ? () => onNode(n.id) : n.term ? () => nav(`/terms/${n.term}`) : undefined;
        const active = path?.includes(n.id);
        return (
          <g key={n.id} transform={`translate(${n.x - 24} ${n.y - 24})`} className={`node${click ? ' clickable' : ''}${active ? ' active' : ''}`}
            onClick={click} tabIndex={click ? 0 : undefined} role={click ? 'link' : undefined} aria-label={click ? `${n.label} の解説を開く` : undefined}
            onKeyDown={click ? (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); click(); } } : undefined}>
            <rect x="-4" y="-4" width="56" height="56" rx="10" className="node-hit" />
            {glyph(n.kind)}
            <text x="24" y="62" textAnchor="middle" className="node-label">{n.label}</text>
            {n.sub && <text x="24" y="76" textAnchor="middle" className="node-sub">{n.sub}</text>}
          </g>
        );
      })}
      <g className="legend">
        {kinds.map((k, i) => (
          <g key={k} transform={`translate(${10 + i * 170} ${legendY})`}>
            <line x1="0" y1="10" x2="34" y2="10" strokeWidth={LINK[k].width} strokeDasharray={LINK[k].dash} className="legend-line" />
            <text x="42" y="14" className="legend-text">{LINK[k].name}</text>
          </g>
        ))}
      </g>
    </svg>
  );
}
