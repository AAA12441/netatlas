// シーケンス図。静的な図解にも、シミュレーターのアニメーションにも使います。
import { glyph } from './Icons';
import type { Actor, SimStep } from '../data/sims';

const W = 640, TOP = 96, ROW = 50;

export function Seq({ actors, steps, shown, active, animate, dur = 1 }: {
  actors: Actor[]; steps: SimStep[]; /** 表示するステップ数 */ shown?: number; /** 強調するステップ */ active?: number; animate?: boolean; dur?: number;
}) {
  const n = shown ?? steps.length;
  const xs = Object.fromEntries(actors.map((a, i) => [a.id, (W / actors.length) * (i + 0.5)]));
  const H = TOP + steps.length * ROW + 16;
  return (
    <svg viewBox={`0 0 ${W} ${H + 26}`} className="diagram seq" role="img" aria-label="通信の順序を示すシーケンス図">
      {actors.map((a) => (
        <g key={a.id}>
          <line x1={xs[a.id]} y1={TOP - 14} x2={xs[a.id]} y2={H} className="lifeline" />
          <g transform={`translate(${xs[a.id] - 20} 4) scale(0.84)`} className="node">{glyph(a.kind)}</g>
          <text x={xs[a.id]} y="58" textAnchor="middle" className="node-label">{a.label}</text>
          {a.sub && <text x={xs[a.id]} y="72" textAnchor="middle" className="node-sub">{a.sub}</text>}
        </g>
      ))}
      {steps.slice(0, n).map((s, i) => {
        const y = TOP + i * ROW + 26, x1 = xs[s.from], x2 = xs[s.to], on = i === active;
        const cls = `msg ${s.style}${on ? ' on' : ''}`;
        if (s.style === 'note') {
          const w = Math.min(250, s.label.length * 13 + 28), x = Math.max(6, Math.min(W - w - 6, x1 - w / 2));
          return (
            <g key={i} className={cls}>
              <rect x={x} y={y - 19} width={w} height="28" rx="6" />
              <text x={x + w / 2} y={y} textAnchor="middle">{s.label}</text>
            </g>
          );
        }
        const dir = x2 > x1 ? 1 : -1;
        const end = s.style === 'lost' ? x1 + (x2 - x1) * 0.55 : x2 - dir * 3;
        return (
          <g key={i} className={cls}>
            <text x={(x1 + x2) / 2} y={y - 8} textAnchor="middle">{s.label}</text>
            <line x1={x1} y1={y} x2={end} y2={y} />
            {s.style === 'bc' && <line x1={x1} y1={y + 4} x2={end} y2={y + 4} />}
            {s.style === 'lost'
              ? <path d={`M${end - 6} ${y - 6}l12 12M${end + 6} ${y - 6}l-12 12`} className="lost-x" />
              : <path d={`M${end} ${y}l${-dir * 9} -5v10z`} className="head" />}
            {on && animate && (
              <circle r="6" cy={y} className="packet">
                <animate attributeName="cx" from={x1} to={end} dur={`${dur}s`} fill="freeze" />
              </circle>
            )}
          </g>
        );
      })}
      <g className="legend" transform={`translate(10 ${H + 4})`}>
        <line x1="0" y1="10" x2="30" y2="10" className="legend-line" strokeWidth="1.8" /><text x="36" y="14" className="legend-text">1 台宛て</text>
        <line x1="110" y1="8" x2="140" y2="8" className="legend-line" strokeWidth="1.8" /><line x1="110" y1="12" x2="140" y2="12" className="legend-line" strokeWidth="1.8" /><text x="146" y="14" className="legend-text">全員宛て (ブロードキャスト)</text>
        <line x1="340" y1="10" x2="362" y2="10" className="legend-line" strokeWidth="1.8" strokeDasharray="4 4" /><path d="M360 5l10 10M370 5l-10 10" className="lost-x" /><text x="378" y="14" className="legend-text">届かない</text>
        <rect x="460" y="1" width="26" height="18" rx="4" className="legend-note" /><text x="492" y="14" className="legend-text">機器内部の動作</text>
      </g>
    </svg>
  );
}
