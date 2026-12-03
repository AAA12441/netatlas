import type { CatId } from './types';

interface Base { id: string; cat: CatId; kind: string; q: string }
export interface ChoiceQ extends Base { type: 'choice'; code?: string; diagram?: string; choices: string[]; answer: number; why: string[] }
export interface InputQ extends Base { type: 'input'; answers: string[]; explain: string }
export interface MatchQ extends Base { type: 'match'; pairs: [string, string][]; explain: string }
export interface ExplainQ extends Base { type: 'explain'; model: string; points: string[] }
export type Question = ChoiceQ | InputQ | MatchQ | ExplainQ;

// 用語ごとのクイズ (Term.quiz) とは別の、形式の異なる問題集です。コマンド出力はすべて架空の学習用データです。
export const QUESTIONS: Question[] = [
  { id: 'q-calc-1', type: 'input', cat: 'basic', kind: 'IP アドレス計算', q: '172.16.37.200/20 のネットワークアドレスを答えてください。', answers: ['172.16.32.0'],
    explain: '/20 は第 3 オクテットの上位 4 ビットまでがネットワーク部です。37 は 2 進数で 0010 0101、上位 4 ビットだけ残すと 0010 0000 = 32。よって 172.16.32.0 です。' },
  { id: 'q-calc-2', type: 'input', cat: 'basic', kind: 'IP アドレス計算', q: '192.168.5.130/25 のブロードキャストアドレスを答えてください。', answers: ['192.168.5.255'],
    explain: '/25 は 128 個ずつの区切りで、130 は 128〜255 の範囲に入ります。範囲の最後である 192.168.5.255 がブロードキャストアドレスです。' },
  { id: 'q-calc-3', type: 'input', cat: 'basic', kind: 'IP アドレス計算', q: '50 台の機器を収容できる最小のサブネットは「/いくつ」ですか。数字だけ答えてください。', answers: ['26', '/26'],
    explain: '/26 はアドレス 64 個、うち機器に使えるのは 62 個で 50 台を収容できます。/27 は 30 個しか使えないので不足します。' },
  { id: 'q-read-1', type: 'choice', cat: 'switching', kind: 'コマンド出力の読み取り', q: 'VLAN 30 の端末だけが、スイッチをまたぐと通信できません。次の出力から分かる原因はどれですか。',
    code: 'SW1# show interfaces trunk\nPort    Mode   Encapsulation  Status     Native vlan\nGi0/24  on     802.1q         trunking   1\n\nPort    Vlans allowed on trunk\nGi0/24  10,20',
    choices: ['Gi0/24 がトランクになっていない', 'トランクの許可 VLAN に 30 が含まれていない', 'ネイティブ VLAN が 1 になっている', 'カプセル化方式が誤っている'], answer: 1,
    why: ['Status が trunking なので、トランクとして動作しています。', '正解。allowed が 10,20 だけで、VLAN 30 のフレームはこのリンクを通れません。', 'ネイティブ VLAN 1 は既定値で、VLAN 30 の不通とは関係ありません。', '802.1q は標準の方式で問題ありません。'] },
  { id: 'q-read-2', type: 'choice', cat: 'ops', kind: 'コマンド出力の読み取り', q: 'PC から Web サイトが開けません。次の結果から、最初に疑うべきものはどれですか。',
    code: 'C:\\> ping 8.8.8.8\n8.8.8.8 からの応答: バイト数 =32 時間 =12ms TTL=117\n\nC:\\> ping www.example.com\nping 要求ではホスト www.example.com が見つかりませんでした。',
    choices: ['LAN ケーブルの断線', 'デフォルトゲートウェイの設定', 'DNS による名前解決', 'DHCP サーバーの停止'], answer: 2,
    why: ['外部の IP アドレスに届いているので、配線は正常です。', '外部の IP アドレスに届いているので、ゲートウェイも正常です。', '正解。IP アドレス指定は成功し、名前指定だけ失敗しているので名前解決の問題です。', 'IP アドレスが取れていなければ、8.8.8.8 にも届きません。'] },
  { id: 'q-read-3', type: 'choice', cat: 'basic', kind: 'コマンド出力の読み取り', q: 'リンクは up しているのに通信が極端に遅いポートがあります。次の出力から最も疑われるものはどれですか。',
    code: 'SW1# show interfaces GigabitEthernet0/5\nGigabitEthernet0/5 is up, line protocol is up\n  Half-duplex, 100Mb/s\n     0 input errors, 0 CRC\n     1843 collisions, 912 late collision',
    choices: ['VLAN の割り当て間違い', 'デュプレックスの不一致', 'IP アドレスの重複', 'STP によるブロッキング'], answer: 1,
    why: ['VLAN が違えば遅いのではなく、まったく通信できません。', '正解。半二重で動作し、レイトコリジョンが増えているのは、対向が全二重で動いている典型的な症状です。', 'IP アドレスの重複では衝突カウンターは増えません。', 'ブロッキング中のポートはデータを転送しません。'] },
  { id: 'q-fault-1', type: 'choice', cat: 'switching', kind: '構成図の間違い探し', diagram: 'q-trunk-miss', q: 'PC-A (VLAN 10) と PC-C (VLAN 10) が通信できません。構成図のどこが誤っていますか。',
    choices: ['PC-A のポートが VLAN 10 のアクセスポートである', 'SW1 側のスイッチ間ポートがトランクである', 'SW2 側のスイッチ間ポートが VLAN 1 のアクセスポートである', 'PC-C のポートが VLAN 10 のアクセスポートである'], answer: 2,
    why: ['端末をつなぐ正しい設定です。', '複数 VLAN を運ぶための正しい設定です。', '正解。SW1 が VLAN 10 のタグを付けて送っても、アクセスポートの SW2 側は受け取れません。両側をトランクにそろえます。', '端末をつなぐ正しい設定です。'] },
  { id: 'q-fault-2', type: 'choice', cat: 'protocol', kind: '障害原因の特定', q: '朝から、ある部署の PC だけ次々とインターネットにつながらなくなりました。つながらない PC の IP アドレスは 192.168.1.x で、ゲートウェイは 192.168.1.1 と表示されます。本来この部署は 10.20.30.0/24 です。原因として最も考えられるものはどれですか。',
    choices: ['DNS サーバーが停止した', 'だれかが家庭用ルーターを LAN に接続し、不正な DHCP サーバーになっている', 'コアスイッチの STP が再計算された', 'インターネット回線が切断された'], answer: 1,
    why: ['DNS の停止では、配られる IP アドレスの範囲は変わりません。', '正解。本来と違う範囲のアドレスが配られているのは、別の DHCP サーバーが応答している証拠です。192.168.1.1 は家庭用ルーターの典型的な初期値です。', 'STP の再計算は一時的な通信断で、アドレスの範囲は変わりません。', '回線断なら全部署に影響し、アドレスの範囲も変わりません。'] },
  { id: 'q-path-1', type: 'choice', cat: 'routing', kind: '通信経路の選択', diagram: 'q-path', q: 'PC (192.168.10.5/24) からサーバー (192.168.20.8/24) へ送るとき、PC が最初にフレームを渡す相手 (宛先 MAC アドレスの持ち主) はどれですか。',
    choices: ['サーバー本体', 'デフォルトゲートウェイ (L3 スイッチの VLAN 10 側)', 'L2 スイッチ', 'ブロードキャストで全員'], answer: 1,
    why: ['サーバーは別のネットワークにいるため、ARP で MAC アドレスを直接調べられません。', '正解。宛先が自分のネットワークの外なので、ゲートウェイの MAC アドレス宛てに送り、あとはゲートウェイが中継します。宛先 IP アドレスはサーバーのままです。', 'L2 スイッチはフレームを中継するだけで、宛先にはなりません。', 'ブロードキャストするのは ARP 要求で、データ本体ではありません。'] },
  { id: 'q-match-1', type: 'match', cat: 'device', kind: '機器と役割の組み合わせ', q: '機器と役割を正しく組み合わせてください。',
    pairs: [['ルーター', '異なるネットワーク間でパケットを中継する'], ['L2 スイッチ', 'MAC アドレスを見て同じ LAN 内で転送する'], ['アクセスポイント', '電波で端末を LAN につなぐ'], ['ファイアウォール', 'ルールに基づいて通信を許可・拒否する'], ['ONU', '光信号と電気信号を変換する']],
    explain: 'ルーターは第 3 層、L2 スイッチは第 2 層で転送します。アクセスポイントは無線と有線の橋渡し、ファイアウォールは通信の関所、ONU は光回線の終端装置です。' },
  { id: 'q-match-2', type: 'match', cat: 'protocol', kind: '機器と役割の組み合わせ', q: 'プロトコルとポート番号を正しく組み合わせてください。',
    pairs: [['SSH', 'TCP 22'], ['DNS', 'UDP/TCP 53'], ['HTTPS', 'TCP 443'], ['SNMP', 'UDP 161'], ['DHCP サーバー', 'UDP 67']],
    explain: '管理用の SSH は 22、名前解決の DNS は 53、暗号化された Web は 443、監視の SNMP は 161、DHCP はサーバー 67・クライアント 68 です。' },
  { id: 'q-explain-1', type: 'explain', cat: 'basic', kind: '自分の言葉で説明', q: 'IP アドレスと MAC アドレスは、なぜ両方必要なのですか。自分の言葉で説明してください。',
    model: 'IP アドレスは最終的な届け先を示し、ネットワークをまたいでも変わりません。MAC アドレスは同じ LAN の中で「次に渡す相手」を示し、ルーターを通るたびに付け替えられます。遠くまで届けるための住所と、隣へ手渡すための宛名という、役割の違う 2 つが必要です。',
    points: ['IP アドレスは最終宛先を示す', 'MAC アドレスは同じ LAN 内の次の相手を示す', 'ルーターを越えると MAC アドレスは書き換わる'] },
  { id: 'q-explain-2', type: 'explain', cat: 'switching', kind: '自分の言葉で説明', q: 'アクセスポートとトランクポートの違いを、タグという言葉を使って説明してください。',
    model: 'アクセスポートは 1 つの VLAN だけに所属し、タグなしのフレームを端末とやり取りします。トランクポートは複数の VLAN のフレームを 1 本で運ぶため、どの VLAN のものか分かるように 802.1Q タグを付けます。',
    points: ['アクセスポートは 1 つの VLAN、タグなし', 'トランクポートは複数の VLAN、タグ付き', '端末にはアクセス、スイッチ間にはトランク'] },
  { id: 'q-explain-3', type: 'explain', cat: 'protocol', kind: '自分の言葉で説明', q: 'PC を LAN につないでから IP アドレスが設定されるまでの流れを、DHCP の 4 つのやり取りで説明してください。',
    model: 'PC が「DHCP サーバーはいますか」と全員に呼びかけ (Discover)、サーバーが「このアドレスを使えます」と提案し (Offer)、PC が「それを使わせてください」と申し込み (Request)、サーバーが「どうぞ」と確定します (Ack)。',
    points: ['Discover: PC がブロードキャストで探す', 'Offer: サーバーがアドレスを提案', 'Request: PC が正式に要求', 'Ack: サーバーが確定'] },
];
