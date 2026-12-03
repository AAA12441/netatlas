import type { IconKind } from '../components/Icons';

export type PortKind = 'rj45' | 'sfp' | 'console' | 'usb' | 'power' | 'led' | 'fiber' | 'reset';
export interface Port { kind: PortKind; label: string; role: string; count?: number }
export interface Device {
  id: string; name: string; icon: IconKind; term: string; role: string;
  front: Port[]; back: Port[]; leds: [string, string][];
  uses: string[]; connect: string; place: string; specs: string[]; faults: string[];
}

// イラストと説明は特定製品ではなく、一般的な構成を示したものです。
// ポートの数や配置、LED の色と意味は製品ごとに異なるため、実機ではマニュアルを確認してください。
export const DEVICES: Device[] = [
  { id: 'router', name: 'ルーター', icon: 'router', term: 'router', role: '社内 LAN とインターネットや他拠点の間で、パケットの行き先を決める。',
    front: [{ kind: 'led', label: 'PWR', role: '電源の状態' }, { kind: 'led', label: 'STATUS', role: '起動・動作の状態' }, { kind: 'rj45', label: 'WAN', role: '回線側 (ONU や通信事業者の機器) につなぐ' }, { kind: 'rj45', label: 'LAN', role: '社内側のスイッチにつなぐ', count: 4 }, { kind: 'console', label: 'CONSOLE', role: 'PC を直接つないで設定する' }, { kind: 'usb', label: 'USB', role: '設定の保存、モバイル回線アダプターなど' }],
    back: [{ kind: 'power', label: 'AC IN', role: '電源ケーブル' }, { kind: 'reset', label: 'RESET', role: '初期化 (長押しで設定が消える機種が多い)' }],
    leds: [['PWR 点灯', '通電中'], ['STATUS 緑点灯', '正常動作 (橙や赤は異常・起動中)'], ['ポート 点灯', 'リンク確立'], ['ポート 点滅', '通信中']],
    uses: ['インターネット接続 (NAT、PPPoE、IPoE)', '拠点間 VPN', '回線の冗長化'], connect: 'WAN ポートを ONU へ、LAN ポートをスイッチへ接続する。', place: 'ネットワークの出入口 (境界)。',
    specs: ['スループット (NAT、VPN 有効時の値)', 'VPN の対地数', 'WAN ポートの数と速度', 'NAT セッション数', '対応するルーティングプロトコル'],
    faults: ['WAN と LAN の差し間違い', 'NAT テーブルのあふれ (端末数が多い環境)', '設定を保存しないまま再起動して元に戻る'] },
  { id: 'l2sw', name: 'L2 スイッチ (PoE 対応)', icon: 'switch', term: 'l2-switch', role: '多数の端末を収容し、同じ VLAN 内でフレームを転送する。PoE 対応機は給電も行う。',
    front: [{ kind: 'led', label: 'SYS', role: 'システムの状態' }, { kind: 'led', label: 'PoE', role: 'PoE の表示モード・電力の警告' }, { kind: 'rj45', label: '1〜8', role: '端末や AP をつなぐ。PoE 対応機はここから給電する', count: 8 }, { kind: 'sfp', label: 'SFP', role: '光トランシーバーを挿し、上位スイッチと光ファイバーでつなぐ (アップリンク)', count: 2 }, { kind: 'console', label: 'CONSOLE', role: 'PC を直接つないで設定する' }],
    back: [{ kind: 'power', label: 'AC IN', role: '電源ケーブル。PoE 機は消費電力が大きい' }],
    leds: [['SYS 緑点灯', '正常動作'], ['ポート 緑点灯 / 点滅', 'リンク確立 / 通信中'], ['ポート 橙', '機種により低速リンク、エラー、STP によるブロックなど意味が異なる'], ['ポート 消灯', '未接続、または shutdown']],
    uses: ['フロアの PC、プリンター、IP 電話の収容', 'アクセスポイントやカメラへの PoE 給電'], connect: '番号付きポートに端末、SFP またはアップリンク用ポートに上位スイッチを接続する。', place: '各フロアや島 (アクセス層)。',
    specs: ['ポート数と速度 (1G / 2.5G / 10G)', 'アップリンクの種類と数', 'PoE の規格と電力予算 (合計 W)', 'VLAN 数、MAC アドレス登録数', '管理機能 (Web、CLI、SNMP)、ファンの有無と騒音'],
    faults: ['ループ接続によるブロードキャストストーム', 'VLAN の割り当て間違い', 'PoE の電力予算超過', '管理機能のないスイッチ (島ハブ) の無断増設'] },
  { id: 'l3sw', name: 'L3 スイッチ', icon: 'l3switch', term: 'l3-switch', role: 'VLAN どうしをルーティングで中継する、社内 LAN の中心。',
    front: [{ kind: 'led', label: 'SYS', role: 'システムの状態' }, { kind: 'led', label: 'STACK', role: 'スタック (複数台を 1 台として動かす機能) の状態' }, { kind: 'rj45', label: '1〜8', role: 'サーバーや下位スイッチをつなぐ', count: 8 }, { kind: 'sfp', label: 'SFP+', role: '10G の光接続。フロアスイッチやサーバーへ', count: 4 }, { kind: 'console', label: 'CONSOLE', role: 'PC を直接つないで設定する' }, { kind: 'rj45', label: 'MGMT', role: '管理専用ポート。通常の通信とは分離されている' }],
    back: [{ kind: 'power', label: 'PSU 1', role: '電源ユニット 1' }, { kind: 'power', label: 'PSU 2', role: '電源ユニット 2 (冗長化。別系統の電源につなぐ)' }],
    leds: [['SYS 緑点灯', '正常動作'], ['PSU 緑', '電源ユニット正常 (消灯や橙は異常)'], ['STACK 点灯', 'スタックのメンバーとして動作中']],
    uses: ['VLAN 間ルーティング', 'フロアスイッチの集約', '各 VLAN のデフォルトゲートウェイ'], connect: '下位のスイッチとはトランクで接続し、2 本以上を束ねて冗長化する。', place: '建物や拠点の中心 (コア層、ディストリビューション層)。',
    specs: ['ルーティング性能と経路数', '10G/25G ポートの数', '冗長電源、スタックの対応', '対応するルーティングプロトコルとライセンス'],
    faults: ['ip routing の有効化漏れ', 'SVI が down (所属ポートがすべて down)', 'ACL の適用方向の間違い'] },
  { id: 'ap', name: 'アクセスポイント', icon: 'ap', term: 'access-point', role: '電波で端末を LAN につなぐ。',
    front: [{ kind: 'led', label: 'STATUS', role: '動作状態。色と点滅で起動中・正常・異常を示す' }],
    back: [{ kind: 'rj45', label: 'LAN/PoE', role: 'スイッチにつなぐ。データと電力の両方を受ける' }, { kind: 'console', label: 'CONSOLE', role: '保守用' }, { kind: 'power', label: 'DC IN', role: 'AC アダプター (PoE を使わない場合)' }, { kind: 'reset', label: 'RESET', role: '初期化' }],
    leds: [['STATUS 緑 / 青', '正常動作 (色は製品により異なる)'], ['STATUS 点滅', '起動中、またはコントローラーを探している'], ['STATUS 橙 / 赤', '異常、または電力不足で機能制限中'], ['消灯', '電源が入っていない (意図的に消灯設定にすることもある)']],
    uses: ['オフィス、店舗、倉庫の無線化', '来客用 Wi-Fi の提供'], connect: 'PoE スイッチと LAN ケーブル 1 本で接続する。複数の SSID を使う場合、スイッチ側はトランクにする。', place: '天井や壁の高い位置。利用者から見通せる場所。',
    specs: ['対応規格 (Wi-Fi 6 / 6E / 7) とストリーム数', '必要な PoE 規格と消費電力', '有線ポートの速度 (2.5G 以上が望ましい)', '管理方式 (コントローラー、クラウド、単体)', '屋外・防塵防水・温度範囲 (倉庫や工場)'],
    faults: ['PoE の電力不足', 'スイッチ側ポートが必要な VLAN を通していない', 'チャネルの重複による干渉', '金属棚や天井裏への設置による電波の遮へい'] },
  { id: 'fw', name: 'ファイアウォール / UTM', icon: 'firewall', term: 'firewall', role: '通信を検査し、ルールに合わないものを止める。',
    front: [{ kind: 'led', label: 'PWR', role: '電源の状態' }, { kind: 'led', label: 'HA', role: '冗長構成 (2 台組) の状態' }, { kind: 'rj45', label: 'WAN', role: 'インターネット側', count: 2 }, { kind: 'rj45', label: 'LAN', role: '社内側', count: 4 }, { kind: 'rj45', label: 'DMZ', role: '公開サーバー用の区画' }, { kind: 'console', label: 'CONSOLE', role: 'PC を直接つないで設定する' }, { kind: 'usb', label: 'USB', role: '設定のバックアップ、ファームウェア更新' }],
    back: [{ kind: 'power', label: 'AC IN', role: '電源ケーブル' }],
    leds: [['PWR 点灯', '通電中'], ['HA 緑', '冗長構成が正常 (主系・待機系の同期が取れている)'], ['HA 橙 / 赤', '相手機器との同期異常']],
    uses: ['インターネット境界の防御', 'DMZ の構築', 'リモートアクセス VPN の終端', '拠点内の区画分け'], connect: 'ポートごとに役割 (ゾーン) を割り当て、ゾーン間の通信をルールで制御する。', place: 'インターネットとの境界、または区画と区画の間。',
    specs: ['ファイアウォールスループットと、セキュリティ機能を有効にしたときのスループット', '同時セッション数', 'VPN の同時接続数', 'ライセンスの種類と更新費用', '冗長構成 (HA) の対応'],
    faults: ['ルールの順序の誤り', 'ライセンス切れによる機能停止', '脆弱性の未修正 (VPN 機能は特に狙われる)', 'セッション数の上限到達'] },
  { id: 'onu', name: 'ONU', icon: 'onu', term: 'onu', role: '光回線の光信号と、LAN の電気信号を変換する。',
    front: [{ kind: 'led', label: '電源', role: '通電の状態' }, { kind: 'led', label: '認証', role: '通信事業者の設備との認証状態' }, { kind: 'led', label: '光回線', role: '光信号の受信状態' }, { kind: 'led', label: 'UNI', role: 'LAN ポートのリンクと通信' }],
    back: [{ kind: 'fiber', label: 'LINE', role: '光ファイバー (光コンセントから)' }, { kind: 'rj45', label: 'UNI', role: 'ルーターの WAN ポートへつなぐ' }, { kind: 'power', label: 'DC IN', role: 'AC アダプター' }],
    leds: [['認証 点灯', '事業者設備との接続が正常'], ['光回線 点灯', '光信号を正常に受信'], ['光回線 消灯 / 点滅', '光信号の異常。光ファイバーの抜けや折れ、回線障害の可能性'], ['UNI 点灯 / 点滅', 'ルーターとリンク確立 / 通信中']],
    uses: ['光回線の終端'], connect: '光コンセントと LINE を光コードで、UNI とルーターの WAN ポートを LAN ケーブルで接続する。', place: '回線の引き込み口。',
    specs: ['通信事業者からの貸与品のため、利用者が選定することは通常ない', 'UNI ポートの速度 (1G / 10G) が契約と合っているか'],
    faults: ['光コードの折れ曲がりや抜け', '電源アダプターの抜け', '10G 契約なのにルーター側が 1G で速度が出ない'] },
];
