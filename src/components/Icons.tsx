// 機器アイコンは全画面で共通。48×48 の枠に、同じ線幅・同じ角丸で描いています。
import type { ReactNode } from 'react';

export type IconKind = 'pc' | 'server' | 'router' | 'switch' | 'l3switch' | 'ap' | 'firewall' | 'cloud' | 'onu' | 'phone' | 'lb';
export const ICON_NAME: Record<IconKind, string> = {
  pc: 'PC', server: 'サーバー', router: 'ルーター', switch: 'L2 スイッチ', l3switch: 'L3 スイッチ', ap: 'アクセスポイント',
  firewall: 'ファイアウォール', cloud: 'インターネット', onu: 'ONU', phone: 'スマートフォン', lb: 'ロードバランサー',
};

const box = { fill: 'var(--icon-fill)', stroke: 'currentColor', strokeWidth: 1.8, strokeLinejoin: 'round' as const };
const ln = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.8, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };

export function glyph(kind: IconKind): ReactNode {
  switch (kind) {
    case 'pc': return <><rect x="8" y="10" width="32" height="21" rx="2.5" {...box} /><path d="M19 38h10M24 31v7" {...ln} /></>;
    case 'server': return <><rect x="13" y="6" width="22" height="36" rx="2.5" {...box} /><path d="M18 14h12M18 21h12" {...ln} /><circle cx="24" cy="33" r="2" fill="currentColor" /></>;
    case 'router': return <><circle cx="24" cy="24" r="17" {...box} /><path d="M24 12v8M24 36v-8M12 24h8M36 24h-8" {...ln} /><path d="M21 15l3-3 3 3M21 33l3 3 3-3M17 21l3 3-3 3M31 21l-3 3 3 3" {...ln} /></>;
    case 'switch': return <><rect x="5" y="13" width="38" height="22" rx="3" {...box} /><path d="M13 20h20M35 28H15" {...ln} /><path d="M30 17l3 3-3 3M18 25l-3 3 3 3" {...ln} /></>;
    case 'l3switch': return <><rect x="5" y="13" width="38" height="22" rx="3" {...box} /><circle cx="24" cy="24" r="7" {...ln} /><path d="M24 19v10M19 24h10M9 20h5M9 28h5M34 20h5M34 28h5" {...ln} /></>;
    case 'ap': return <><rect x="11" y="30" width="26" height="9" rx="3" {...box} /><path d="M24 26v4M17 22a10 10 0 0 1 14 0M12 17a17 17 0 0 1 24 0" {...ln} /><circle cx="24" cy="25" r="1.6" fill="currentColor" /></>;
    case 'firewall': return <><rect x="7" y="10" width="34" height="28" rx="2.5" {...box} /><path d="M7 19.3h34M7 28.6h34M18 10v9.3M30 10v9.3M24 19.3v9.3M18 28.6V38M30 28.6V38" {...ln} /></>;
    case 'cloud': return <path d="M14 36a8 8 0 0 1-1-15.9A11 11 0 0 1 34 17a9.5 9.5 0 0 1 0 19z" {...box} />;
    case 'onu': return <><rect x="9" y="15" width="30" height="18" rx="3" {...box} /><circle cx="16" cy="24" r="1.6" fill="currentColor" /><circle cx="22" cy="24" r="1.6" fill="currentColor" /><path d="M28 24c1.5-4 3 4 4.5 0s3 4 4.500 0" {...ln} strokeWidth={1.4} /></>;
    case 'phone': return <><rect x="15" y="6" width="18" height="36" rx="4" {...box} /><path d="M21 36h6" {...ln} /></>;
    case 'lb': return <><rect x="7" y="16" width="16" height="16" rx="3" {...box} /><path d="M23 24h6M29 24l8-9M29 24h9M29 24l8 9" {...ln} /></>;
  }
}

export function DeviceIcon({ kind, size = 28 }: { kind: IconKind; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={ICON_NAME[kind]} className="dev-icon">{glyph(kind)}</svg>;
}

// ---- UI 用の小さなアイコン (24×24) ----
const UI: Record<string, string> = {
  home: 'M4 11l8-7 8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z',
  book: 'M5 4h9a4 4 0 0 1 4 4v12H9a4 4 0 0 1-4-4zM5 16a4 4 0 0 1 4-4h9',
  device: 'M3 9h18v6H3zM7 12h.01M11 12h.01M15 12h3',
  map: 'M5 5v14M5 6h10l-2 3 2 3H5M12 19h7',
  play: 'M7 5l11 7-11 7z',
  wrench: 'M14 6a4 4 0 0 0 5 5l-9 9-4-4 9-9zM5 19l1 1',
  terminal: 'M3 5h18v14H3zM7 10l3 2-3 2M12 15h5',
  compare: 'M4 6h7v12H4zM13 6h7v12h-7z',
  tool: 'M4 4h16v16H4zM4 9h16M9 9v11',
  card: 'M4 7h13v11H4zM7 4h13v11',
  star: 'M12 4l2.4 5 5.6.7-4.1 3.8 1 5.5-4.900-2.700L7.100 19l1-5.500L4 9.700l5.600-.7z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2',
  gear: 'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM12 3v3M12 18v3M3 12h3M18 12h3M5.600 5.600l2.100 2.100M16.300 16.300l2.100 2.100M5.600 18.400l2.100-2.100M16.300 7.700l2.100-2.100',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4',
  menu: 'M4 7h16M4 12h16M4 17h16',
  copy: 'M9 9h10v11H9zM5 15V4h10',
  check: 'M5 12l5 5 9-10',
  x: 'M6 6l12 12M18 6L6 18',
};
export function Ui({ name, size = 20 }: { name: keyof typeof UI | string; size?: number }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={UI[name]} /></svg>;
}
