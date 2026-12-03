export interface Step { title: string; goal: string; terms: string[] }

// 前のステップの知識が次のステップの前提になる順番で並べています。
export const ROADMAP: Step[] = [
  { title: 'ネットワークの基本', goal: 'LAN と WAN の違い、データが小分けで運ばれることを説明できる。', terms: ['lan', 'wan', 'tcpip', 'packet', 'bandwidth'] },
  { title: 'OSI 参照モデル', goal: '7 つの層の役割と、フレーム・パケットの違いを説明できる。', terms: ['osi', 'frame', 'unicast', 'broadcast', 'multicast'] },
  { title: 'IP アドレスと MAC アドレス', goal: '2 種類のアドレスの役割の違いと、ARP の動きを説明できる。', terms: ['ip-address', 'mac-address', 'ipv4', 'private-ip', 'arp', 'ipv6'] },
  { title: 'ネットワーク機器', goal: 'ルーター、スイッチ、アクセスポイントの役割を区別できる。', terms: ['router', 'l2-switch', 'hub', 'access-point', 'firewall', 'onu', 'l3-switch'] },
  { title: '基本プロトコル', goal: 'TCP と UDP の違い、DHCP と DNS の役割を説明できる。', terms: ['tcp', 'udp', 'port-number', 'dhcp', 'dns', 'icmp', 'http', 'https'] },
  { title: 'サブネット', goal: 'CIDR 表記からネットワークアドレスとホスト数を計算できる。', terms: ['subnet-mask', 'cidr', 'default-gateway', 'mtu'] },
  { title: 'スイッチング', goal: 'スイッチが MAC アドレスを学習して転送する仕組みと、ループの危険を説明できる。', terms: ['mac-table', 'duplex', 'stp', 'rstp', 'lacp', 'loop-detection'] },
  { title: 'VLAN', goal: 'アクセスポートとトランクポートを使い分け、タグの有無を説明できる。', terms: ['vlan', 'access-port', 'trunk-port', 'dot1q', 'tagged-vlan', 'untagged-vlan', 'native-vlan', 'pvid'] },
  { title: 'ルーティング', goal: 'ルーティングテーブルを読み、VLAN 間ルーティングを説明できる。', terms: ['routing-table', 'static-route', 'dynamic-routing', 'inter-vlan-routing', 'ospf', 'metric', 'vrrp'] },
  { title: '無線 LAN', goal: '周波数帯の特徴とチャネル設計、電波の強さの読み方を説明できる。', terms: ['wifi', 'ssid', 'band-24', 'band-5', 'channel', 'interference', 'rssi', 'roaming', 'wpa2', 'wpa3'] },
  { title: 'セキュリティ', goal: 'NAT、ACL、VPN の役割と、DMZ による区画分けを説明できる。', terms: ['nat', 'napt', 'acl', 'dmz', 'ipsec', 'site-vpn', 'remote-vpn', 'ssl-vpn', 'dot1x'] },
  { title: 'ネットワーク構築', goal: '配線、光、PoE を含めて小規模オフィスの構成を組み立てられる。', terms: ['lan-cable', 'cat6a', 'rj45', 'optical-fiber', 'sfp', 'poe', 'poe-plus', 'poe-switch', 'patch-panel', 'ups'] },
  { title: '運用・監視', goal: '監視とログ収集の仕組み、品質指標の意味を説明できる。', terms: ['ping', 'traceroute', 'snmp', 'syslog', 'ntp', 'latency', 'jitter', 'packet-loss', 'throughput', 'redundancy'] },
  { title: 'トラブルシューティング', goal: '層ごとに切り分け、コマンドの出力から原因を絞り込める。', terms: ['packet-capture', 'wireshark', 'port-mirroring', 'lldp', 'failover', 'netflow'] },
  { title: 'クラウド・高度な技術', goal: 'クラウドの仮想ネットワークと、データセンターの構成を説明できる。', terms: ['vpc', 'cloud-vpn', 'sd-wan', 'zero-trust', 'spine-leaf', 'vxlan', 'bgp', 'sdn'] },
];
