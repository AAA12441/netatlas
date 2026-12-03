// VLAN シミュレーターの判定ロジック (教育用の簡易モデル)。
// 構成: PC-A, PC-B ─ SW1 ══ SW2 ─ PC-C, PC-D。VLAN 間ルーティングは SW1 の L3 機能 (SVI) が担当。

export type Pc = 'A' | 'B' | 'C' | 'D';
export interface Uplink { mode: 'trunk' | 'access'; allowed: number[]; native: number }
export interface VlanCfg { pc: Record<Pc, number>; sw1: Uplink; sw2: Uplink; routing: boolean }
export interface Hop { at: string; text: string; state: 'ok' | 'warn' | 'ng' }
export interface VlanResult { ok: boolean; hops: Hop[]; path: string[] }

export const VLANS = [10, 20, 30];
export const defaultCfg = (): VlanCfg => ({
  pc: { A: 10, B: 20, C: 10, D: 20 },
  sw1: { mode: 'trunk', allowed: [10, 20, 30], native: 1 },
  sw2: { mode: 'trunk', allowed: [10, 20, 30], native: 1 },
  routing: false,
});
const swOf = (p: Pc) => (p === 'A' || p === 'B' ? 'SW1' : 'SW2');

/** スイッチ間リンクを VLAN v のフレームが渡れるか。渡れたら到着側での VLAN 番号を返す */
function cross(from: Uplink, to: Uplink, v: number, fromName: string, toName: string, hops: Hop[]): number | null {
  let tagged: boolean;
  if (from.mode === 'trunk') {
    if (v !== from.native && !from.allowed.includes(v)) {
      hops.push({ at: fromName, state: 'ng', text: `スイッチ間ポートの許可 VLAN に ${v} が含まれないため、フレームを送り出さず破棄。` });
      return null;
    }
    tagged = v !== from.native;
  } else {
    if (v !== from.native) {
      hops.push({ at: fromName, state: 'ng', text: `スイッチ間ポートがアクセスポート (VLAN ${from.native}) のため、VLAN ${v} のフレームは送り出されない。` });
      return null;
    }
    tagged = false;
  }
  hops.push({ at: fromName, state: 'ok', text: tagged ? `VLAN ${v} のタグ (802.1Q) を付けて ${toName} へ送信。` : `タグなしで ${toName} へ送信 (${from.mode === 'trunk' ? 'ネイティブ VLAN' : 'アクセスポート'})。` });
  if (tagged) {
    if (to.mode !== 'trunk') {
      hops.push({ at: toName, state: 'ng', text: '受信側がアクセスポートのため、タグ付きフレームを破棄 (多くの機器の標準動作。機種により異なる)。' });
      return null;
    }
    if (!to.allowed.includes(v)) {
      hops.push({ at: toName, state: 'ng', text: `受信側の許可 VLAN に ${v} が含まれないため破棄。` });
      return null;
    }
    hops.push({ at: toName, state: 'ok', text: `タグを読み取り VLAN ${v} のフレームとして受信。` });
    return v;
  }
  const out = to.native;
  if (out !== v) hops.push({ at: toName, state: 'warn', text: `タグなしフレームを自分の${to.mode === 'trunk' ? 'ネイティブ VLAN' : 'アクセス VLAN'} ${out} として受信。送信側では VLAN ${v} だったため、VLAN が入れ替わっている (ネイティブ VLAN 不一致)。` });
  else hops.push({ at: toName, state: 'ok', text: `タグなしフレームを VLAN ${out} として受信。` });
  return out;
}

export function simulate(cfg: VlanCfg, src: Pc, dst: Pc): VlanResult {
  const hops: Hop[] = [];
  const sSw = swOf(src), dSw = swOf(dst);
  const up = (n: string) => (n === 'SW1' ? cfg.sw1 : cfg.sw2);
  const other = (n: string) => (n === 'SW1' ? 'SW2' : 'SW1');
  const sv = cfg.pc[src], dv = cfg.pc[dst];
  const path = [src, sSw];
  hops.push({ at: sSw, state: 'ok', text: `PC-${src} からのタグなしフレームを、アクセスポートの VLAN ${sv} として受信。` });
  const deliver = (v: number): VlanResult => {
    if (v === dv) {
      hops.push({ at: dSw, state: 'ok', text: `PC-${dst} のアクセスポート (VLAN ${dv}) からタグを外して送信。通信成功。` });
      return { ok: true, hops, path: [...path, dst] };
    }
    hops.push({ at: dSw, state: 'ng', text: `フレームは VLAN ${v}、PC-${dst} のポートは VLAN ${dv}。VLAN が異なるため届かない。${cfg.routing ? '' : 'VLAN をまたぐには VLAN 間ルーティングが必要。'}` });
    return { ok: false, hops, path };
  };
  const fail = (): VlanResult => ({ ok: false, hops, path });

  if (sv === dv || !cfg.routing) {
    let cur = sv;
    if (sSw !== dSw) {
      const r = cross(up(sSw), up(dSw), cur, sSw, dSw, hops);
      if (r === null) return fail();
      cur = r; path.push(dSw);
    }
    return deliver(cur);
  }
  // VLAN 間ルーティング (SW1 の SVI)
  let cur = sv;
  if (sSw !== 'SW1') {
    const r = cross(up(sSw), up('SW1'), cur, sSw, 'SW1', hops);
    if (r === null) return fail();
    cur = r; path.push('SW1');
  }
  hops.push({ at: 'SW1', state: 'ok', text: `宛先が別のネットワークなので、PC はデフォルトゲートウェイ (SW1 の VLAN ${cur} インターフェース) へ送る。SW1 が VLAN ${cur} から VLAN ${dv} へルーティング。` });
  cur = dv;
  if (dSw !== 'SW1') {
    const r = cross(up('SW1'), up(other('SW1')), cur, 'SW1', dSw, hops);
    if (r === null) return fail();
    cur = r; path.push(dSw);
  }
  return deliver(cur);
}
