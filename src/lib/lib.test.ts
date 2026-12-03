import { describe, expect, it } from 'vitest';
import { compressIPv6, convertBase, expandIPv6, parseCidr, parseMac, prefixFromMask, ipToInt, subnet, transferSeconds } from './ip';
import { defaultCfg, simulate } from './vlan';
import { review } from './srs';
import { norm, searchTerms } from './search';
import { TERMS, TERM_MAP } from '../data';
import { COMPARES } from '../data/compares';
import { ROADMAP } from '../data/roadmap';
import { QUESTIONS } from '../data/questions';

describe('IPv4 サブネット計算', () => {
  it('/24 の基本', () => {
    const s = subnet('192.168.1.10', 24)!;
    expect([s.network, s.broadcast, s.first, s.last, s.usable, s.mask]).toEqual(['192.168.1.0', '192.168.1.255', '192.168.1.1', '192.168.1.254', 254, '255.255.255.0']);
  });
  it('/26 の途中のアドレス', () => {
    const s = subnet('10.0.0.200', 26)!;
    expect([s.network, s.broadcast, s.usable, s.wildcard]).toEqual(['10.0.0.192', '10.0.0.255', 62, '0.0.0.63']);
  });
  it('/31 は 2 個とも使用可能でブロードキャストなし', () => {
    const s = subnet('10.1.1.5', 31)!;
    expect([s.network, s.broadcast, s.first, s.last, s.usable]).toEqual(['10.1.1.4', null, '10.1.1.4', '10.1.1.5', 2]);
  });
  it('/32 はホスト 1 台', () => {
    const s = subnet('10.1.1.5', 32)!;
    expect([s.first, s.last, s.usable, s.broadcast]).toEqual(['10.1.1.5', '10.1.1.5', 1, null]);
  });
  it('/0 と上位ビットが立つアドレス', () => {
    expect(subnet('200.1.2.3', 0)!.total).toBe(4294967296);
    expect(subnet('255.255.255.255', 30)!.network).toBe('255.255.255.252');
    expect(subnet('172.16.5.9', 20)!.network).toBe('172.16.0.0');
    expect(subnet('172.16.5.9', 20)!.usable).toBe(4094);
  });
  it('不正入力を拒否', () => {
    expect(subnet('256.1.1.1', 24)).toBeNull();
    expect(subnet('1.1.1', 24)).toBeNull();
    expect(subnet('1.1.1.1', 33)).toBeNull();
  });
  it('マスク表記とプレフィックス', () => {
    expect(parseCidr('192.168.0.1 255.255.255.128')).toEqual({ ip: '192.168.0.1', prefix: 25 });
    expect(parseCidr('192.168.0.1/8')).toEqual({ ip: '192.168.0.1', prefix: 8 });
    expect(parseCidr('192.168.0.1 255.0.255.0')).toBeNull();
    expect(prefixFromMask(ipToInt('0.0.0.0')!)).toBe(0);
    expect(prefixFromMask(ipToInt('255.255.255.255')!)).toBe(32);
  });
  it('アドレス種別', () => {
    expect(subnet('172.31.0.1', 16)!.kind).toContain('プライベート');
    expect(subnet('172.32.0.1', 16)!.kind).toContain('グローバル');
    expect(subnet('169.254.3.4', 16)!.kind).toContain('リンクローカル');
  });
});

describe('IPv6 / MAC / 基数 / 転送時間', () => {
  it('IPv6 展開と省略 (RFC 5952)', () => {
    expect(expandIPv6('2001:db8::1')).toBe('2001:0db8:0000:0000:0000:0000:0000:0001');
    expect(compressIPv6('2001:0db8:0000:0000:0000:0000:0000:0001')).toBe('2001:db8::1');
    expect(compressIPv6('2001:db8:0:1:0:0:0:1')).toBe('2001:db8:0:1::1');
    expect(compressIPv6('2001:0:0:1:0:0:1:1')).toBe('2001::1:0:0:1:1'); // 同じ長さなら最初
    expect(compressIPv6('2001:db8:0:1:1:1:1:1')).toBe('2001:db8:0:1:1:1:1:1'); // 単独の 0 は省略しない
    expect(compressIPv6('::')).toBe('::');
    expect(compressIPv6('0:0:0:0:0:0:0:1')).toBe('::1');
    expect(compressIPv6('FE80::0')).toBe('fe80::');
    expect(expandIPv6('1::2::3')).toBeNull();
    expect(expandIPv6('1:2:3')).toBeNull();
    expect(expandIPv6('12345::')).toBeNull();
  });
  it('MAC 形式変換', () => {
    const m = parseMac('00-1A-2B-3C-4D-5E')!;
    expect([m.colon, m.dot, m.oui, m.local, m.group]).toEqual(['00:1a:2b:3c:4d:5e', '001a.2b3c.4d5e', '00:1A:2B', false, false]);
    expect(parseMac('ffff.ffff.ffff')!.group).toBe(true);
    expect(parseMac('02:00:00:00:00:01')!.local).toBe(true);
    expect(parseMac('00:1A:2B')).toBeNull();
  });
  it('基数変換', () => {
    expect(convertBase('255', 10)).toEqual({ bin: '11111111', dec: '255', hex: 'FF' });
    expect(convertBase('0xC0', 16)!.dec).toBe('192');
    expect(convertBase('11000000', 2)!.dec).toBe('192');
    expect(convertBase('12', 2)).toBeNull();
  });
  it('転送時間: 1GB を 100Mbps で 80 秒', () => {
    expect(transferSeconds(1e9, 100e6)).toBe(80);
  });
});

describe('VLAN シミュレーター', () => {
  it('初期設定: 同一 VLAN はトランク越しに届き、別 VLAN は届かない', () => {
    const c = defaultCfg();
    expect(simulate(c, 'A', 'C').ok).toBe(true);
    expect(simulate(c, 'A', 'C').path).toEqual(['A', 'SW1', 'SW2', 'C']);
    expect(simulate(c, 'A', 'B').ok).toBe(false);
    expect(simulate(c, 'A', 'D').ok).toBe(false);
  });
  it('許可 VLAN から外すとその VLAN だけ不通', () => {
    const c = defaultCfg(); c.sw2.allowed = [20, 30];
    expect(simulate(c, 'A', 'C').ok).toBe(false);
    expect(simulate(c, 'B', 'D').ok).toBe(true);
  });
  it('VLAN 間ルーティングで別 VLAN に届く', () => {
    const c = defaultCfg(); c.routing = true;
    expect(simulate(c, 'A', 'B').ok).toBe(true);
    expect(simulate(c, 'C', 'B').ok).toBe(true);
    expect(simulate(c, 'C', 'D').path).toEqual(['C', 'SW2', 'SW1', 'SW2', 'D']);
  });
  it('片側がアクセスポートだとタグ付きフレームは破棄', () => {
    const c = defaultCfg(); c.sw2 = { mode: 'access', allowed: [], native: 10 };
    expect(simulate(c, 'A', 'C').ok).toBe(false);
    c.sw1 = { mode: 'access', allowed: [], native: 10 };
    expect(simulate(c, 'A', 'C').ok).toBe(true);
    expect(simulate(c, 'B', 'D').ok).toBe(false);
  });
  it('ネイティブ VLAN 不一致で VLAN が入れ替わる', () => {
    const c = defaultCfg(); c.sw1.native = 10; c.sw2.native = 20;
    const r = simulate(c, 'A', 'C');
    expect(r.ok).toBe(false);
    expect(r.hops.some((h) => h.state === 'warn')).toBe(true);
    expect(simulate(c, 'A', 'D').ok).toBe(true); // VLAN10 のフレームが VLAN20 に漏れる
  });
});

describe('間隔反復', () => {
  it('正解を続けると間隔が伸び、忘れると 1 日に戻る', () => {
    let c = review(undefined, 2, 100);
    expect(c.due).toBe(101);
    c = review(c, 2, 101); expect(c.interval).toBe(3);
    c = review(c, 2, 104); expect(c.interval).toBe(8);
    const lapsed = review(c, 0, 112);
    expect([lapsed.interval, lapsed.reps, lapsed.lapses]).toEqual([1, 0, 1]);
    expect(lapsed.ease).toBeLessThan(c.ease);
    expect(review({ ...c, ease: 1.3 }, 0, 1).ease).toBe(1.3);
  });
});

describe('検索', () => {
  const ids = (q: string) => searchTerms(TERMS, q).map((t) => t.id);
  it('表記揺れを正規化', () => {
    expect(norm('ルーター')).toBe(norm('るーた'));
    expect(norm('ＩＥＥＥ 802.1Q')).toBe('ieee8021q');
  });
  it('日本語・英語・略称・読み・別表記で到達できる', () => {
    expect(ids('ルータ')[0]).toBe('router');
    expect(ids('でぃーえいちしーぴー')[0]).toBe('dhcp');
    expect(ids('dynamic host')[0]).toBe('dhcp');
    expect(ids('タグ')).toContain('tagged-vlan');
    expect(ids('Tagged')).toContain('tagged-vlan');
    expect(ids('802.1Q')).toContain('dot1q');
    expect(ids('すいっち')).toContain('l2-switch');
  });
  it('あいまい検索 (打ち間違い)', () => {
    expect(ids('ルーテング')).toContain('routing-table');
  });
});

describe('データ整合性', () => {
  it('用語 ID が重複せず、必須項目が埋まっている', () => {
    expect(new Set(TERMS.map((t) => t.id)).size).toBe(TERMS.length);
    for (const t of TERMS) {
      expect(t.one.length, t.id).toBeGreaterThan(5);
      expect(t.easy.length, t.id).toBeGreaterThan(20);
      expect(t.tech.length, t.id).toBeGreaterThan(20);
    }
  });
  it('100 語以上を収録', () => expect(TERMS.length).toBeGreaterThanOrEqual(100));
  it('関連用語・比較・ロードマップ・問題のリンク先がすべて存在する', () => {
    const missing: string[] = [];
    const check = (from: string, id: string) => { if (!TERM_MAP[id]) missing.push(`${from} -> ${id}`); };
    TERMS.forEach((t) => t.related?.forEach((r) => check(t.id, r)));
    COMPARES.forEach((c) => c.terms.forEach((r) => check(c.id, r)));
    ROADMAP.forEach((s) => s.terms.forEach((r) => check(s.title, r)));
    expect(missing).toEqual([]);
  });
  it('用語クイズと問題集は全選択肢に解説がある', () => {
    TERMS.forEach((t) => { if (t.quiz) { expect(t.quiz.why.length, t.id).toBe(t.quiz.choices.length); expect(t.quiz.answer).toBeLessThan(t.quiz.choices.length); } });
    QUESTIONS.forEach((q) => { if (q.type === 'choice') expect(q.why.length, q.id).toBe(q.choices.length); });
  });
});
