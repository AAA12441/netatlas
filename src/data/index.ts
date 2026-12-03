import type { Category, CatId, Term } from './types';
import basic from './terms/basic';
import device from './terms/device';
import switching from './terms/switching';
import routing from './terms/routing';
import protocol from './terms/protocol';
import wireless from './terms/wireless';
import security from './terms/security';
import physical from './terms/physical';
import cloud from './terms/cloud';
import ops from './terms/ops';

// 用語を追加するときは data/terms/ の該当ファイルに 1 件追記するだけで、検索・一覧・学習機能に反映されます。
export const CATEGORIES: Category[] = [
  { id: 'basic', name: 'ネットワーク基礎', desc: 'アドレス、階層モデル、通信の基本単位' },
  { id: 'device', name: 'ネットワーク機器', desc: 'ルーター、スイッチ、無線、セキュリティ機器' },
  { id: 'switching', name: 'スイッチング', desc: 'VLAN、トランク、STP、リンクアグリゲーション' },
  { id: 'routing', name: 'ルーティング', desc: '経路制御とゲートウェイ冗長' },
  { id: 'protocol', name: 'プロトコル', desc: 'TCP/UDP と主要なアプリケーションプロトコル' },
  { id: 'wireless', name: '無線 LAN', desc: '周波数帯、チャネル、電波、暗号化' },
  { id: 'security', name: 'セキュリティ', desc: 'アクセス制御、NAT、VPN、ゼロトラスト' },
  { id: 'physical', name: '物理インフラ・配線', desc: 'ケーブル、光、トランシーバー、電源、PoE' },
  { id: 'cloud', name: 'クラウド・データセンター', desc: '仮想ネットワーク、オーバーレイ、SDN' },
  { id: 'ops', name: '運用・監視', desc: '監視、ログ、品質指標、冗長化' },
];
export const CAT_NAME = Object.fromEntries(CATEGORIES.map((c) => [c.id, c.name])) as Record<CatId, string>;

export const TERMS: Term[] = [...basic, ...device, ...switching, ...routing, ...protocol, ...wireless, ...security, ...physical, ...cloud, ...ops];
export const TERM_MAP: Record<string, Term> = Object.fromEntries(TERMS.map((t) => [t.id, t]));
export const termsOf = (cat: CatId) => TERMS.filter((t) => t.cat === cat);

/** 日付から決まる「今日の用語」(入門〜中級から選ぶ) */
export function termOfDay(d = new Date()): Term {
  const pool = TERMS.filter((t) => t.level <= 3);
  const n = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000);
  return pool[((n * 37) % pool.length + pool.length) % pool.length];
}

export const OSI_LAYERS = ['', '物理層', 'データリンク層', 'ネットワーク層', 'トランスポート層', 'セッション層', 'プレゼンテーション層', 'アプリケーション層'];
