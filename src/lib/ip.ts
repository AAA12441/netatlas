// IPv4 / IPv6 / MAC / 基数変換などの純粋関数。UI から分離し、単体テスト対象にしています。

export const ipToInt = (s: string): number | null => {
  const p = s.trim().split('.');
  if (p.length !== 4) return null;
  let n = 0;
  for (const x of p) {
    if (!/^\d{1,3}$/.test(x) || +x > 255) return null;
    n = n * 256 + +x;
  }
  return n;
};
export const intToIp = (n: number) => [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.');
export const maskFromPrefix = (p: number) => (p === 0 ? 0 : (0xffffffff << (32 - p)) >>> 0);
export const prefixFromMask = (mask: number): number | null => {
  const inv = ~mask >>> 0;
  if ((inv & (inv + 1)) !== 0) return null; // 1 が連続していないマスクは不正
  return 32 - Math.round(Math.log2(inv + 1));
};
export const toBin = (n: number) => [24, 16, 8, 0].map((s) => ((n >>> s) & 255).toString(2).padStart(8, '0')).join('.');

export interface Subnet {
  ip: string; prefix: number; mask: string; wildcard: string;
  network: string; broadcast: string | null; first: string; last: string;
  total: number; usable: number; kind: string; note: string;
  ipBin: string; maskBin: string;
}

export function addressKind(n: number): string {
  const a = n >>> 24, b = (n >>> 16) & 255;
  if (a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168)) return 'プライベートアドレス (RFC 1918)';
  if (a === 127) return 'ループバック';
  if (a === 169 && b === 254) return 'リンクローカル (APIPA)';
  if (a === 100 && b >= 64 && b <= 127) return '共有アドレス空間 (CGNAT, RFC 6598)';
  if (a >= 224 && a <= 239) return 'マルチキャスト';
  if (a >= 240) return '予約済み';
  if (a === 0) return '「このネットワーク」を示す特殊アドレス';
  return 'グローバルアドレス';
}

export function subnet(ipStr: string, prefix: number): Subnet | null {
  const ip = ipToInt(ipStr);
  if (ip === null || !Number.isInteger(prefix) || prefix < 0 || prefix > 32) return null;
  const mask = maskFromPrefix(prefix);
  const net = (ip & mask) >>> 0;
  const bc = (net | (~mask >>> 0)) >>> 0;
  const total = 2 ** (32 - prefix);
  let usable: number, first: number, last: number, broadcast: string | null, note: string;
  if (prefix === 32) {
    usable = 1; first = last = ip; broadcast = null;
    note = '/32 は 1 台だけを指すホストルートです。ネットワークアドレスやブロードキャストアドレスという区別はありません。';
  } else if (prefix === 31) {
    usable = 2; first = net; last = bc; broadcast = null;
    note = '/31 はルーター同士を 1 対 1 でつなぐ区間用で、2 個とも機器に割り当てられます (RFC 3021)。ブロードキャストアドレスはありません。';
  } else {
    usable = total - 2; first = net + 1; last = bc - 1; broadcast = intToIp(bc);
    note = `アドレス総数 ${total.toLocaleString()} 個から、ネットワークアドレスとブロードキャストアドレスの 2 個を除いた数が機器に割り当てられます。`;
  }
  return {
    ip: intToIp(ip), prefix, mask: intToIp(mask), wildcard: intToIp(~mask >>> 0),
    network: intToIp(net), broadcast, first: intToIp(first), last: intToIp(last),
    total, usable, kind: addressKind(ip), note, ipBin: toBin(ip), maskBin: toBin(mask),
  };
}

/** "192.168.1.10/24" や "192.168.1.10 255.255.255.0" を解釈する */
export function parseCidr(input: string): { ip: string; prefix: number } | null {
  const s = input.trim();
  const m = s.match(/^([\d.]+)\s*(?:\/\s*(\d{1,2})|\s+([\d.]+))$/);
  if (!m) return null;
  if (ipToInt(m[1]) === null) return null;
  if (m[2] !== undefined) return +m[2] <= 32 ? { ip: m[1], prefix: +m[2] } : null;
  const mask = ipToInt(m[3]);
  if (mask === null) return null;
  const p = prefixFromMask(mask);
  return p === null ? null : { ip: m[1], prefix: p };
}

// ---- IPv6 (RFC 5952 の表記ルール) ----
export function expandIPv6(input: string): string | null {
  const s = input.trim().toLowerCase();
  if (!/^[0-9a-f:]+$/.test(s) || s.includes(':::')) return null;
  const parts = s.split('::');
  if (parts.length > 2) return null;
  const head = parts[0] ? parts[0].split(':') : [];
  const tail = parts.length === 2 && parts[1] ? parts[1].split(':') : [];
  let groups: string[];
  if (parts.length === 2) {
    const fill = 8 - head.length - tail.length;
    if (fill < 1) return null;
    groups = [...head, ...Array(fill).fill('0'), ...tail];
  } else groups = head;
  if (groups.length !== 8 || groups.some((g) => !/^[0-9a-f]{1,4}$/.test(g))) return null;
  return groups.map((g) => g.padStart(4, '0')).join(':');
}

export function compressIPv6(input: string): string | null {
  const full = expandIPv6(input);
  if (!full) return null;
  const g = full.split(':').map((x) => x.replace(/^0+(?=.)/, ''));
  // 最も長い 0 の連続 (2 個以上) を :: に。長さが同じなら最初のものを省略する。
  let best = -1, bestLen = 0;
  for (let i = 0; i < 8; ) {
    if (g[i] !== '0') { i++; continue; }
    let j = i;
    while (j < 8 && g[j] === '0') j++;
    if (j - i > bestLen) { best = i; bestLen = j - i; }
    i = j;
  }
  if (bestLen < 2) return g.join(':');
  return `${g.slice(0, best).join(':')}::${g.slice(best + bestLen).join(':')}`;
}

// ---- MAC アドレス ----
export interface MacInfo { colon: string; hyphen: string; dot: string; plain: string; oui: string; local: boolean; group: boolean }
export function parseMac(input: string): MacInfo | null {
  const h = input.replace(/[\s:.\-]/g, '').toLowerCase();
  if (!/^[0-9a-f]{12}$/.test(h)) return null;
  const pairs = h.match(/.{2}/g)!;
  const first = parseInt(pairs[0], 16);
  return {
    colon: pairs.join(':'), hyphen: pairs.join('-').toUpperCase(), dot: h.match(/.{4}/g)!.join('.'), plain: h,
    oui: pairs.slice(0, 3).join(':').toUpperCase(), local: (first & 2) !== 0, group: (first & 1) !== 0,
  };
}

// ---- 基数変換 ----
export function convertBase(input: string, base: 2 | 10 | 16): { bin: string; dec: string; hex: string } | null {
  const s = input.trim().replace(/^0[xb]/i, '').replace(/[\s_]/g, '');
  const ok = base === 2 ? /^[01]+$/ : base === 10 ? /^\d+$/ : /^[0-9a-f]+$/i;
  if (!ok.test(s) || s.length > 64) return null;
  let n: bigint;
  try { n = base === 10 ? BigInt(s) : BigInt((base === 2 ? '0b' : '0x') + s); } catch { return null; }
  return { bin: n.toString(2), dec: n.toString(10), hex: n.toString(16).toUpperCase() };
}

// ---- 転送時間 ---- size: バイト, bps: ビット/秒, efficiency: 実効率 (0-1)
export const transferSeconds = (bytes: number, bps: number, efficiency = 1) =>
  bps > 0 && efficiency > 0 ? (bytes * 8) / (bps * efficiency) : Infinity;
export function formatDuration(sec: number): string {
  if (!isFinite(sec)) return '計算できません';
  if (sec < 1) return `${(sec * 1000).toFixed(0)} ミリ秒`;
  const h = Math.floor(sec / 3600), m = Math.floor((sec % 3600) / 60), s = Math.round(sec % 60);
  return [h ? `${h} 時間` : '', m ? `${m} 分` : '', `${s} 秒`].filter(Boolean).join(' ');
}
