import type { IconKind } from '../components/Icons';

export interface Actor { id: string; label: string; kind: IconKind; sub?: string; term?: string }
export interface SimStep {
  from: string; to: string; label: string; detail: string;
  /** uni: ユニキャスト / bc: ブロードキャスト / lost: 届かず消える / note: 機器内部の動作 */
  style: 'uni' | 'bc' | 'lost' | 'note';
  /** この時点の表 (NAT テーブル、キャッシュなど) */
  table?: { title: string; head: string[]; rows: string[][] };
}
export interface Scenario { id: string; title: string; summary: string; actors: Actor[]; steps: SimStep[]; outcome: string; ok: boolean }
export interface Sim { id: string; title: string; desc: string; term: string; scenarios: Scenario[] }

const pc: Actor = { id: 'pc', label: 'PC', kind: 'pc', sub: '設定前' };
const dhcpSrv: Actor = { id: 'srv', label: 'DHCP サーバー', kind: 'server', sub: '192.168.10.2', term: 'dhcp' };

export const SIMS: Sim[] = [
  { id: 'dhcp', title: 'DHCP シミュレーター', term: 'dhcp', desc: 'IP アドレスが自動で設定されるまでの 4 つのやり取り (DORA) と、失敗するケースを比べます。',
    scenarios: [
      { id: 'ok', title: '正常', summary: 'PC とサーバーが同じ VLAN にある基本の動作。', ok: true, actors: [pc, dhcpSrv],
        steps: [
          { from: 'pc', to: 'srv', style: 'bc', label: 'Discover', detail: 'PC はまだ自分の IP アドレスもサーバーの場所も知りません。送信元 0.0.0.0、宛先 255.255.255.255 のブロードキャストで「DHCP サーバーはいますか」と呼びかけます (UDP 68 → 67)。' },
          { from: 'srv', to: 'pc', style: 'uni', label: 'Offer  192.168.10.25', detail: 'サーバーは空いているアドレスを 1 つ選び、「192.168.10.25 を使えます」と提案します。サブネットマスク、ゲートウェイ、DNS サーバー、リース期間も一緒に知らせます。' },
          { from: 'pc', to: 'srv', style: 'bc', label: 'Request', detail: 'PC は「192.168.10.25 を使わせてください」と正式に要求します。ほかにも DHCP サーバーがいた場合に「そちらの提案は使いません」と伝える意味もあるため、これもブロードキャストです。' },
          { from: 'srv', to: 'pc', style: 'uni', label: 'Ack', detail: 'サーバーが「どうぞ」と確定します。PC はここで初めてアドレスを自分に設定します。', table: { title: 'PC に設定された内容', head: ['項目', '値'], rows: [['IP アドレス', '192.168.10.25'], ['サブネットマスク', '255.255.255.0'], ['ゲートウェイ', '192.168.10.1'], ['DNS サーバー', '192.168.10.2'], ['リース期間', '8 時間']] } },
        ], outcome: '4 つのやり取りで設定が完了しました。リース期間の半分が過ぎると、PC は更新を要求します。' },
      { id: 'down', title: 'サーバー停止', summary: 'DHCP サーバーが応答しない場合。', ok: false, actors: [pc, { ...dhcpSrv, sub: '停止中' }],
        steps: [
          { from: 'pc', to: 'srv', style: 'lost', label: 'Discover', detail: 'PC は Discover をブロードキャストしますが、サーバーが停止しているため返事がありません。' },
          { from: 'pc', to: 'srv', style: 'lost', label: 'Discover (再送)', detail: 'PC は間隔を空けながら何度か再送します。' },
          { from: 'pc', to: 'pc', style: 'note', label: '169.254.x.x を自分で設定', detail: 'あきらめた Windows などの端末は、169.254.0.0/16 の範囲からアドレスを自分で選びます (APIPA)。このアドレスでは同じ状態の端末どうししか通信できません。', table: { title: 'PC の状態', head: ['項目', '値'], rows: [['IP アドレス', '169.254.37.81'], ['ゲートウェイ', '(なし)']] } },
        ], outcome: 'IP アドレスが 169.254.x.x になっていたら、DHCP サーバーから取得できなかった証拠です。' },
      { id: 'exhaust', title: 'アドレス枯渇', summary: '配れるアドレスが残っていない場合。', ok: false, actors: [pc, { ...dhcpSrv, sub: '空き 0 個' }],
        steps: [
          { from: 'pc', to: 'srv', style: 'bc', label: 'Discover', detail: 'Discover はサーバーに届きます。' },
          { from: 'srv', to: 'srv', style: 'note', label: '空きアドレスなし', detail: 'サーバーは配布範囲 (プール) を探しますが、すべて貸し出し中です。提案できるアドレスがないため、Offer を返しません。', table: { title: 'サーバーのアドレスプール', head: ['範囲', '貸出中', '空き'], rows: [['192.168.10.20 〜 .99', '80', '0']] } },
          { from: 'pc', to: 'pc', style: 'note', label: '169.254.x.x を自分で設定', detail: 'PC から見ると、サーバー停止のときと同じ症状になります。原因の区別にはサーバー側のリース状況の確認が必要です。' },
        ], outcome: '来客用 Wi-Fi などで起きやすい障害です。リース期間の短縮や範囲の拡張で対処します。' },
      { id: 'novlan', title: '別 VLAN・リレーなし', summary: 'サーバーが別の VLAN にあり、中継の設定がない場合。', ok: false,
        actors: [{ ...pc, sub: 'VLAN 10' }, { id: 'gw', label: 'L3 スイッチ', kind: 'l3switch', sub: 'リレー設定なし', term: 'l3-switch' }, { ...dhcpSrv, sub: 'VLAN 100' }],
        steps: [
          { from: 'pc', to: 'gw', style: 'bc', label: 'Discover', detail: 'Discover はブロードキャストなので、VLAN 10 の中の全員に届きます。L3 スイッチにも届きます。' },
          { from: 'gw', to: 'gw', style: 'note', label: 'ブロードキャストは中継しない', detail: 'ルーターや L3 スイッチは、ブロードキャストを別のネットワークへ中継しません。Discover は VLAN 100 のサーバーまで届かずに終わります。' },
          { from: 'pc', to: 'pc', style: 'note', label: '169.254.x.x を自分で設定', detail: 'サーバーは正常に動いているのに、PC はアドレスを取得できません。' },
        ], outcome: 'VLAN を新設したときの定番の設定漏れです。次の「別 VLAN・リレーあり」と比べてください。' },
      { id: 'relay', title: '別 VLAN・リレーあり', summary: 'L3 スイッチが DHCP リレーとして中継する場合。', ok: true,
        actors: [{ ...pc, sub: 'VLAN 10' }, { id: 'gw', label: 'L3 スイッチ', kind: 'l3switch', sub: 'DHCP リレー', term: 'l3-switch' }, { ...dhcpSrv, sub: 'VLAN 100 / 192.168.100.10' }],
        steps: [
          { from: 'pc', to: 'gw', style: 'bc', label: 'Discover', detail: 'PC は通常どおり Discover をブロードキャストします。' },
          { from: 'gw', to: 'srv', style: 'uni', label: 'Discover (中継)', detail: 'リレーエージェントは Discover を受け取り、受信したインターフェースのアドレス (192.168.10.1) を「giaddr」欄に書き込んで、サーバー宛てのユニキャストに変えて転送します。' },
          { from: 'srv', to: 'gw', style: 'uni', label: 'Offer', detail: 'サーバーは giaddr を見て「192.168.10.0/24 の端末だ」と判断し、その範囲用のプールからアドレスを選びます。返事はリレーエージェント宛てに送ります。' },
          { from: 'gw', to: 'pc', style: 'uni', label: 'Offer  192.168.10.25', detail: 'リレーエージェントが PC へ届けます。' },
          { from: 'pc', to: 'gw', style: 'bc', label: 'Request', detail: 'Request も同じようにリレーされます。' },
          { from: 'gw', to: 'srv', style: 'uni', label: 'Request (中継)', detail: 'ユニキャストでサーバーへ。' },
          { from: 'srv', to: 'gw', style: 'uni', label: 'Ack', detail: 'サーバーが確定します。' },
          { from: 'gw', to: 'pc', style: 'uni', label: 'Ack', detail: 'PC にアドレスが設定されます。' },
        ], outcome: 'Cisco では ip helper-address、他社では DHCP リレー、DHCP リレーエージェントなどの名称で設定します。' },
    ] },
  { id: 'arp', title: 'ARP シミュレーター', term: 'arp', desc: 'IP アドレスしか知らない相手の MAC アドレスを調べる流れを確認します。',
    scenarios: [
      { id: 'first', title: '初めての通信', summary: 'ARP テーブルに相手の情報がない状態から。', ok: true,
        actors: [{ id: 'a', label: 'PC-A', kind: 'pc', sub: '192.168.10.25' }, { id: 'sw', label: 'スイッチ', kind: 'switch', term: 'l2-switch' }, { id: 'b', label: 'PC-B', kind: 'pc', sub: '192.168.10.30' }],
        steps: [
          { from: 'a', to: 'a', style: 'note', label: 'ARP テーブルを確認', detail: 'PC-A は 192.168.10.30 にデータを送りたいのですが、フレームを作るには相手の MAC アドレスが必要です。ARP テーブルを見ても載っていません。', table: { title: 'PC-A の ARP テーブル', head: ['IP アドレス', 'MAC アドレス'], rows: [['(登録なし)', '']] } },
          { from: 'a', to: 'sw', style: 'bc', label: 'ARP 要求', detail: '「192.168.10.30 の方、MAC アドレスを教えてください」と、宛先 MAC FF:FF:FF:FF:FF:FF のブロードキャストで送ります。' },
          { from: 'sw', to: 'b', style: 'bc', label: 'ARP 要求 (全ポートへ)', detail: 'スイッチはブロードキャストを同じ VLAN の全ポートへ転送します。同時に PC-A の MAC アドレスとポートを学習します。関係のない機器は要求を無視します。' },
          { from: 'b', to: 'sw', style: 'uni', label: 'ARP 応答', detail: '該当する PC-B だけが「私です。MAC アドレスは 00:00:5E:00:53:1E です」と、PC-A 宛てのユニキャストで答えます。' },
          { from: 'sw', to: 'a', style: 'uni', label: 'ARP 応答', detail: 'スイッチは PC-A のポートだけに転送します。PC-A は結果を ARP テーブルに記録します。', table: { title: 'PC-A の ARP テーブル', head: ['IP アドレス', 'MAC アドレス'], rows: [['192.168.10.30', '00:00:5E:00:53:1E']] } },
          { from: 'a', to: 'b', style: 'uni', label: 'データ', detail: '宛先 MAC アドレスが分かったので、本来送りたかったデータを送信します。' },
        ], outcome: '要求はブロードキャスト、応答はユニキャストです。結果は数分間キャッシュされます。' },
      { id: 'gw', title: '別ネットワーク宛て', summary: '宛先が LAN の外にある場合、だれの MAC アドレスを調べるか。', ok: true,
        actors: [{ id: 'a', label: 'PC-A', kind: 'pc', sub: '192.168.10.25/24' }, { id: 'r', label: 'ルーター', kind: 'router', sub: '192.168.10.1', term: 'default-gateway' }, { id: 's', label: 'サーバー', kind: 'server', sub: '203.0.113.80' }],
        steps: [
          { from: 'a', to: 'a', style: 'note', label: '宛先は LAN の外', detail: '203.0.113.80 は自分のネットワーク (192.168.10.0/24) の外です。直接は届かないので、デフォルトゲートウェイに渡すことにします。' },
          { from: 'a', to: 'r', style: 'bc', label: 'ARP 要求 (192.168.10.1 は?)', detail: '調べるのはサーバーではなく、ゲートウェイの MAC アドレスです。ARP は同じ LAN の中でしか使えません。' },
          { from: 'r', to: 'a', style: 'uni', label: 'ARP 応答', detail: 'ルーターが自分の MAC アドレスを答えます。' },
          { from: 'a', to: 'r', style: 'uni', label: 'データ (宛先 IP はサーバー)', detail: 'フレームの宛先 MAC アドレスはルーター、パケットの宛先 IP アドレスはサーバーのままです。' },
          { from: 'r', to: 's', style: 'uni', label: 'データ (MAC を付け替え)', detail: 'ルーターはルーティングテーブルで次の送り先を決め、新しいフレームに包み直して送ります。IP アドレスは変わらず、MAC アドレスだけが区間ごとに変わります。' },
        ], outcome: 'IP アドレスは最終宛先、MAC アドレスは「次に渡す相手」を示します。' },
    ] },
  { id: 'dns', title: 'DNS シミュレーター', term: 'dns', desc: '名前から IP アドレスを調べる流れと、キャッシュの効果、障害時の動作を比べます。',
    scenarios: [
      { id: 'miss', title: 'キャッシュなし', summary: 'だれも答えを覚えていない状態から順にたどる。', ok: true,
        actors: [{ id: 'pc', label: 'PC', kind: 'pc' }, { id: 'res', label: 'キャッシュ DNS', kind: 'server', sub: 'フルリゾルバー' }, { id: 'root', label: 'ルート', kind: 'server' }, { id: 'tld', label: '.com', kind: 'server', sub: 'TLD' }, { id: 'auth', label: '権威 DNS', kind: 'server', sub: 'example.com' }],
        steps: [
          { from: 'pc', to: 'res', style: 'uni', label: 'www.example.com は?', detail: 'PC は、設定されている DNS サーバー (キャッシュ DNS) に「全部調べて答えだけください」と頼みます (再帰問い合わせ)。' },
          { from: 'res', to: 'root', style: 'uni', label: 'www.example.com は?', detail: 'キャッシュ DNS は答えを知らないので、いちばん上のルートサーバーに聞きます。' },
          { from: 'root', to: 'res', style: 'uni', label: '.com の担当はこちら', detail: 'ルートサーバーは答えそのものは知りませんが、「.com の担当サーバーに聞いてください」と案内します。' },
          { from: 'res', to: 'tld', style: 'uni', label: 'www.example.com は?', detail: '.com の担当に同じ質問をします。' },
          { from: 'tld', to: 'res', style: 'uni', label: 'example.com の担当はこちら', detail: '「example.com の権威サーバーに聞いてください」と案内します。' },
          { from: 'res', to: 'auth', style: 'uni', label: 'www.example.com は?', detail: 'ようやく、答えを持っているサーバーにたどり着きます。' },
          { from: 'auth', to: 'res', style: 'uni', label: '203.0.113.80 (TTL 300)', detail: '権威サーバーが答えます。TTL 300 は「300 秒間は覚えていてよい」という意味です。' },
          { from: 'res', to: 'pc', style: 'uni', label: '203.0.113.80', detail: 'キャッシュ DNS は答えを PC に返し、自分でも覚えておきます。', table: { title: 'キャッシュ DNS の記憶', head: ['名前', '種類', '値', '残り'], rows: [['www.example.com', 'A', '203.0.113.80', '300 秒']] } },
        ], outcome: '初回は 4 往復かかりました。PC はこのあと 203.0.113.80 へ接続します。' },
      { id: 'hit', title: 'キャッシュあり', summary: '直前にだれかが同じ名前を調べていた場合。', ok: true,
        actors: [{ id: 'pc', label: 'PC', kind: 'pc' }, { id: 'res', label: 'キャッシュ DNS', kind: 'server', sub: 'フルリゾルバー' }, { id: 'root', label: 'ルート', kind: 'server' }, { id: 'tld', label: '.com', kind: 'server', sub: 'TLD' }, { id: 'auth', label: '権威 DNS', kind: 'server', sub: 'example.com' }],
        steps: [
          { from: 'pc', to: 'res', style: 'uni', label: 'www.example.com は?', detail: 'PC がキャッシュ DNS に問い合わせます。' },
          { from: 'res', to: 'res', style: 'note', label: 'キャッシュに答えあり', detail: 'TTL の期限内の答えが残っています。外部には問い合わせません。', table: { title: 'キャッシュ DNS の記憶', head: ['名前', '種類', '値', '残り'], rows: [['www.example.com', 'A', '203.0.113.80', '212 秒']] } },
          { from: 'res', to: 'pc', style: 'uni', label: '203.0.113.80', detail: 'すぐに答えが返ります。' },
        ], outcome: '1 往復で済みました。DNS の設定を変えてもすぐ反映されないのは、このキャッシュが TTL の間残るためです。' },
      { id: 'fail', title: 'DNS サーバー障害', summary: 'キャッシュ DNS が応答しない場合。', ok: false,
        actors: [{ id: 'pc', label: 'PC', kind: 'pc' }, { id: 'res', label: 'キャッシュ DNS', kind: 'server', sub: '停止中' }, { id: 'web', label: 'Web サーバー', kind: 'server', sub: '203.0.113.80' }],
        steps: [
          { from: 'pc', to: 'res', style: 'lost', label: 'www.example.com は?', detail: 'DNS サーバーが応答しません。PC は数秒待って再送します。' },
          { from: 'pc', to: 'res', style: 'lost', label: '(再送)', detail: '予備の DNS サーバーが設定されていれば、そちらに切り替えます。この例では設定されていません。' },
          { from: 'pc', to: 'pc', style: 'note', label: '名前解決に失敗', detail: 'ブラウザーには「サーバーの IP アドレスが見つかりません」のように表示されます。' },
          { from: 'pc', to: 'web', style: 'uni', label: 'ping 203.0.113.80 → 応答あり', detail: 'IP アドレスを直接指定すると通信できます。ネットワークの経路は正常で、名前解決だけが壊れていると分かります。' },
        ], outcome: '「IP アドレスなら通じるが、名前では通じない」は DNS 障害の決定的な特徴です。' },
    ] },
  { id: 'tcp', title: 'TCP シミュレーター', term: 'tcp', desc: '接続の確立、届かなかったときの再送、UDP との違いを比べます。',
    scenarios: [
      { id: 'hs', title: '3 ウェイハンドシェイク', summary: 'データを送る前の接続の確立。', ok: true,
        actors: [{ id: 'c', label: 'クライアント', kind: 'pc' }, { id: 's', label: 'サーバー', kind: 'server', sub: 'TCP 443' }],
        steps: [
          { from: 'c', to: 's', style: 'uni', label: 'SYN  seq=1000', detail: 'クライアントが「接続したい。こちらの番号は 1000 から始めます」と伝えます。' },
          { from: 's', to: 'c', style: 'uni', label: 'SYN/ACK  seq=5000 ack=1001', detail: 'サーバーが「了解 (次は 1001 を待っています)。こちらの番号は 5000 から始めます」と答えます。' },
          { from: 'c', to: 's', style: 'uni', label: 'ACK  ack=5001', detail: 'クライアントが「了解 (次は 5001 を待っています)」と返して、接続が確立します。' },
          { from: 'c', to: 's', style: 'uni', label: 'データ  seq=1001 (100 バイト)', detail: '確立後、データを送ります。' },
          { from: 's', to: 'c', style: 'uni', label: 'ACK  ack=1101', detail: 'サーバーは「1100 番まで受け取りました。次は 1101 番をください」と確認応答を返します。' },
        ], outcome: '双方が相手の開始番号を確認し合うので、3 回のやり取りが必要です。' },
      { id: 'retx', title: '再送制御', summary: '途中でデータが失われた場合。', ok: true,
        actors: [{ id: 'c', label: 'クライアント', kind: 'pc' }, { id: 's', label: 'サーバー', kind: 'server' }],
        steps: [
          { from: 'c', to: 's', style: 'uni', label: 'データ  seq=1001', detail: '1 つ目のデータは無事に届きます。' },
          { from: 's', to: 'c', style: 'uni', label: 'ACK  ack=1101', detail: '確認応答が返ります。' },
          { from: 'c', to: 's', style: 'lost', label: 'データ  seq=1101', detail: '2 つ目のデータが途中で失われました。サーバーには届いていません。' },
          { from: 'c', to: 'c', style: 'note', label: '確認応答が来ない', detail: 'クライアントは確認応答を待ちますが、一定時間 (再送タイムアウト) たっても届きません。' },
          { from: 'c', to: 's', style: 'uni', label: 'データ  seq=1101 (再送)', detail: '同じデータをもう一度送ります。' },
          { from: 's', to: 'c', style: 'uni', label: 'ACK  ack=1201', detail: '今度は届き、確認応答が返ります。アプリケーションからは、何事もなかったように見えます。' },
        ], outcome: 'データは欠けずに届きますが、待ち時間の分だけ遅くなります。パケットロスが多い回線で TCP が遅くなるのはこのためです。' },
      { id: 'udp', title: 'UDP の場合', summary: '同じ状況を UDP で送ると。', ok: false,
        actors: [{ id: 'c', label: 'クライアント', kind: 'pc' }, { id: 's', label: 'サーバー', kind: 'server' }],
        steps: [
          { from: 'c', to: 's', style: 'uni', label: 'データ 1', detail: '接続の確立はありません。いきなりデータを送ります。' },
          { from: 'c', to: 's', style: 'lost', label: 'データ 2', detail: '2 つ目が途中で失われました。' },
          { from: 'c', to: 's', style: 'uni', label: 'データ 3', detail: 'クライアントは失われたことに気付かず、次を送ります。確認応答も再送もありません。' },
          { from: 's', to: 's', style: 'note', label: '受け取ったのは 1 と 3', detail: 'データ 2 は失われたままです。必要ならアプリケーションが自分で対処します。' },
        ], outcome: '通話や映像では、遅れて届く再送データは役に立たないため、失われた分はあきらめて先へ進む UDP が向いています。' },
    ] },
  { id: 'nat', title: 'NAT シミュレーター', term: 'napt', desc: 'プライベートアドレスがグローバルアドレスへ変換され、戻りの通信が元の端末に届く仕組みを確認します。',
    scenarios: [
      { id: 'napt', title: 'NAPT (2 台が同時に通信)', summary: '1 つのグローバルアドレスを 2 台で共有する。', ok: true,
        actors: [{ id: 'a', label: 'PC-A', kind: 'pc', sub: '192.168.1.10' }, { id: 'b', label: 'PC-B', kind: 'pc', sub: '192.168.1.11' }, { id: 'r', label: 'ルーター', kind: 'router', sub: '外側 198.51.100.5', term: 'router' }, { id: 's', label: 'Web サーバー', kind: 'server', sub: '203.0.113.80' }],
        steps: [
          { from: 'a', to: 'r', style: 'uni', label: '送信元 192.168.1.10:51000', detail: 'PC-A が Web サーバー (203.0.113.80:443) へ送信します。送信元はプライベートアドレスです。' },
          { from: 'r', to: 's', style: 'uni', label: '送信元 198.51.100.5:40001', detail: 'ルーターは送信元をグローバルアドレスと別のポート番号に書き換え、その対応を NAT テーブルに記録します。', table: { title: 'ルーターの NAT テーブル', head: ['内側 (変換前)', '外側 (変換後)', '宛先'], rows: [['192.168.1.10:51000', '198.51.100.5:40001', '203.0.113.80:443']] } },
          { from: 'b', to: 'r', style: 'uni', label: '送信元 192.168.1.11:51000', detail: 'PC-B も同じサーバーへ送信します。送信元ポートが PC-A と偶然同じ 51000 でした。' },
          { from: 'r', to: 's', style: 'uni', label: '送信元 198.51.100.5:40002', detail: 'ルーターは別のポート番号 40002 を割り当てます。サーバーからは、どちらも 198.51.100.5 からの通信に見えます。', table: { title: 'ルーターの NAT テーブル', head: ['内側 (変換前)', '外側 (変換後)', '宛先'], rows: [['192.168.1.10:51000', '198.51.100.5:40001', '203.0.113.80:443'], ['192.168.1.11:51000', '198.51.100.5:40002', '203.0.113.80:443']] } },
          { from: 's', to: 'r', style: 'uni', label: '宛先 198.51.100.5:40002', detail: 'サーバーからの返事がルーターに届きます。' },
          { from: 'r', to: 'b', style: 'uni', label: '宛先 192.168.1.11:51000', detail: 'ルーターは NAT テーブルでポート 40002 を探し、PC-B 宛てに書き戻して届けます。ポート番号で端末を見分けています。' },
        ], outcome: 'ポート番号も変換することで、1 つのグローバルアドレスを多数の端末で共有できます。' },
      { id: 'inbound', title: '外部から始まる通信', summary: 'NAT テーブルに記録がない通信が届いた場合。', ok: false,
        actors: [{ id: 'a', label: 'PC-A', kind: 'pc', sub: '192.168.1.10' }, { id: 'r', label: 'ルーター', kind: 'router', sub: '外側 198.51.100.5' }, { id: 'x', label: '外部の機器', kind: 'server', sub: '203.0.113.99' }],
        steps: [
          { from: 'x', to: 'r', style: 'uni', label: '宛先 198.51.100.5:3389', detail: 'インターネット側から、ルーターのグローバルアドレス宛てに接続要求が届きます。' },
          { from: 'r', to: 'r', style: 'note', label: 'NAT テーブルに該当なし', detail: 'この通信に対応する記録がないため、ルーターは内側のどの端末に渡せばよいか分かりません。破棄します。', table: { title: 'ルーターの NAT テーブル', head: ['内側 (変換前)', '外側 (変換後)', '宛先'], rows: [['(該当する記録なし)', '', '']] } },
        ], outcome: '内側から始めた通信の返事だけが通ります。外部に公開するには、静的 NAT やポート転送の設定が必要です。ただし NAT は防御機能ではないため、ファイアウォールと併用します。' },
    ] },
];
