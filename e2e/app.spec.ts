import { expect, test, type Page } from '@playwright/test';

const ROUTES = ['', 'terms', 'terms/vlan', 'terms/dhcp', 'terms/osi', 'terms/poe', 'terms/channel', 'terms/optical-fiber', 'terms/frame', 'terms/latency', 'devices', 'devices?d=l2sw', 'commands', 'compare', 'compare?a=router&b=l3-switch',
  'trouble', 'trouble/no-ip', 'trouble/loop', 'tools', 'tools?tab=poe', 'tools?tab=rj45', 'tools?tab=ipv6', 'sims', 'sims/vlan', 'sims/dhcp', 'sims/nat', 'roadmap', 'study', 'bookmarks', 'history', 'settings', 'menu'];

function watch(page: Page) {
  const errors: string[] = [], external: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('request', (r) => { const u = r.url(); if (!u.startsWith('http://localhost:4173/') && !u.startsWith('data:') && !u.startsWith('blob:')) external.push(u); });
  return { errors, external };
}
const noSideScroll = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1);
const open = (page: Page, route: string) => page.goto(`./#/${route}`);

test('全画面: 表示できる・コンソールエラーなし・外部通信なし・横スクロールなし', async ({ page }) => {
  const w = watch(page);
  for (const r of ROUTES) {
    await open(page, r);
    await expect(page.locator('main h1').first(), r).toBeVisible();
    expect(await noSideScroll(page), `横スクロール: ${r}`).toBe(true);
  }
  expect(w.errors).toEqual([]);
  expect(w.external).toEqual([]);
});

test('用語ページを直接開いて再読み込みしても表示される (404 にならない)', async ({ page }) => {
  await open(page, 'terms/trunk-port');
  await page.reload();
  await expect(page.locator('h1')).toHaveText('トランクポート');
});

test('存在しないページは案内を表示する', async ({ page }) => {
  await open(page, 'no-such-page');
  await expect(page.locator('h1')).toHaveText('ページが見つかりません');
  await open(page, 'terms/no-such-term');
  await expect(page.locator('h1')).toHaveText('用語が見つかりません');
});

test('検索: タグ / Tagged / 802.1Q から関連用語に到達できる', async ({ page }) => {
  for (const [q, want] of [['タグ', 'タグ VLAN'], ['Tagged', 'タグ VLAN'], ['802.1Q', 'IEEE 802.1Q'], ['るーたー', 'ルーター'], ['dhcp', 'DHCP']]) {
    await open(page, `terms?q=${encodeURIComponent(q)}`);
    await expect(page.locator('.rows .row-title').filter({ hasText: want }).first(), q).toBeVisible();
  }
  await open(page, 'terms?cat=wireless&level=1');
  await expect(page.locator('.rows .row')).toHaveCount(4);
});

test('ホームの検索候補から用語ページへ移動できる', async ({ page }) => {
  await open(page, '');
  await page.getByRole('searchbox', { name: '用語を検索' }).fill('VLAN');
  await page.locator('.suggest a').first().click();
  await expect(page.locator('h1')).toHaveText('VLAN');
});

test('構成図の機器から用語ページへ移動できる', async ({ page }) => {
  await open(page, 'terms/lan');
  await page.getByRole('link', { name: 'ルーター の解説を開く' }).click();
  await expect(page.locator('h1')).toHaveText('ルーター');
});

test('説明の切り替えとブックマーク・メモが保存される', async ({ page }) => {
  await open(page, 'terms/vlan');
  await page.getByRole('tab', { name: '技術者向け' }).click();
  await expect(page.locator('.desc')).toContainText('IEEE 802.1Q');
  await page.getByRole('button', { name: 'ブックマーク' }).click();
  await page.getByLabel('個人メモ').fill('本社は VLAN 10 が営業');
  await page.getByLabel('個人メモ').blur();
  await page.getByRole('button', { name: '復習リストに追加' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'ブックマーク済み' })).toBeVisible();
  await expect(page.getByLabel('個人メモ')).toHaveValue('本社は VLAN 10 が営業');
  await expect(page.locator('.desc')).toContainText('IEEE 802.1Q');
  await open(page, 'bookmarks');
  await expect(page.locator('.rows .row-title').filter({ hasText: 'VLAN' }).first()).toBeVisible();
  await open(page, 'study');
  await expect(page.locator('.flash-card h2')).toHaveText('VLAN');
  await page.getByRole('button', { name: '答えを表示' }).click();
  await page.getByRole('button', { name: /できた/ }).click();
  await expect(page.getByText('今日の復習は完了')).toBeVisible();
});

test('理解度チェック: 正解と各選択肢の解説が表示される', async ({ page }) => {
  await open(page, 'terms/vlan');
  await page.getByRole('button', { name: /ルーターまたは L3 スイッチによるルーティング/ }).click();
  await expect(page.locator('.choice.right')).toHaveCount(1);
  await expect(page.locator('.why')).toHaveCount(4);
});

test('サブネット計算: /26・/31・/32 を正しく処理する', async ({ page }) => {
  await open(page, 'tools?tab=subnet');
  const input = page.getByLabel(/IP アドレスとプレフィックス/);
  const out = (label: string) => page.locator('.out', { hasText: label }).locator('code');
  await expect(out('ネットワークアドレス')).toHaveText('192.168.10.128/26');
  await expect(out('ブロードキャストアドレス')).toHaveText('192.168.10.191');
  await expect(out('割り当てできる数')).toHaveText('62');
  await input.fill('10.1.1.5/31');
  await expect(out('ブロードキャストアドレス')).toHaveText('なし');
  await expect(out('割り当てできる数')).toHaveText('2');
  await input.fill('10.1.1.5/32');
  await expect(out('割り当てできる範囲')).toHaveText('10.1.1.5');
  await input.fill('10.1.1.5 255.255.254.0');
  await expect(out('ネットワークアドレス')).toHaveText('10.1.0.0/23');
  await input.fill('999.1.1.1/24');
  await expect(page.locator('.tool .empty')).toBeVisible();
});

test('その他のツール: ポート検索・IPv6・MAC・PoE', async ({ page }) => {
  await open(page, 'tools?tab=port');
  await page.getByLabel(/ポート番号またはサービス名/).fill('443');
  await expect(page.locator('.tbl tbody tr')).toHaveCount(1);
  await open(page, 'tools?tab=ipv6');
  await expect(page.locator('.out', { hasText: '省略形' }).locator('code')).toHaveText('2001:db8::ff00:42:8329');
  await open(page, 'tools?tab=mac');
  await expect(page.locator('.out', { hasText: 'ドット区切り' }).locator('code')).toHaveText('0000.5e00.531e');
  await open(page, 'tools?tab=poe');
  await expect(page.locator('.budget .result')).toContainText('電力不足'); // 240 + 92.4 + 61.6 = 394 W > 370 W
  await page.getByLabel(/スイッチの電力予算/).fill('740');
  await expect(page.locator('.budget .result')).toContainText('給電可能');
});

test('DHCP シミュレーター: ステップ実行・再生・リセット・シナリオ切り替え', async ({ page }) => {
  await open(page, 'sims/dhcp');
  for (const label of ['Discover', 'Offer', 'Request', 'Ack']) {
    await page.getByRole('button', { name: '1 ステップ進む' }).click();
    await expect(page.locator('.step-box h3')).toContainText(label);
  }
  await expect(page.locator('.result.ok')).toContainText('通信成功');
  await page.getByRole('button', { name: 'リセット' }).click();
  await expect(page.locator('.player-pos')).toHaveText('0 / 4');
  await page.getByRole('tab', { name: 'サーバー停止' }).click();
  await page.getByLabel('速度').selectOption('2');
  await page.getByRole('button', { name: '再生', exact: true }).click();
  await expect(page.locator('.result.ng')).toContainText('169.254', { timeout: 15_000 });
});

test('VLAN シミュレーター: 設定に応じて通信可否が変わる', async ({ page }) => {
  await open(page, 'sims/vlan');
  const run = async () => { await expect(page.locator('.player-pos')).toHaveText(/^0 \//); for (let i = 0; i < 8; i++) { const b = page.getByRole('button', { name: '1 ステップ進む' }); if (await b.isDisabled()) break; await b.click(); } };
  await run();
  await expect(page.locator('.result.ok')).toBeVisible();
  await page.getByRole('button', { name: '許可 VLAN の追加漏れ' }).click();
  await run();
  await expect(page.locator('.result.ng')).toBeVisible();
  await expect(page.locator('.hops li.ng')).toContainText('許可 VLAN に 10 が含まれない');
  await page.getByRole('button', { name: '正常な設定に戻す' }).click();
  await page.getByLabel('宛先').selectOption('D');
  await run();
  await expect(page.locator('.result.ng')).toBeVisible();
  await page.getByLabel('SW1 で VLAN 間ルーティングを有効にする').check();
  await run();
  await expect(page.locator('.result.ok')).toBeVisible();
});

test('障害切り分けフロー: 質問に答えると原因候補に到達する', async ({ page }) => {
  await open(page, 'trouble/no-ip');
  await page.getByRole('button', { name: 'いいえ', exact: true }).click();
  await page.getByRole('button', { name: 'いいえ', exact: true }).click();
  await page.getByRole('button', { name: 'いいえ', exact: true }).click();
  await expect(page.locator('.flow-result')).toContainText('DHCP リレーが未設定');
  await page.getByRole('button', { name: '最初からやり直す' }).click();
  await expect(page.locator('.flow-q')).toBeVisible();
});

test('コマンド辞典: 絞り込みとコピー', async ({ page, context, browserName }) => {
  if (browserName === 'chromium') await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await open(page, 'commands');
  await page.getByRole('tab', { name: '設定を変更する' }).click();
  await expect(page.locator('.cmd')).toHaveCount(2);
  await expect(page.locator('.cmd .tag.danger').first()).toHaveText('設定を変更する');
  await page.getByRole('tab', { name: '状態確認のみ' }).click();
  await page.getByLabel('コマンドを検索').fill('show vlan');
  await page.locator('.cmd summary').first().click();
  await page.locator('.cmd[open] .code .btn').first().click();
  await expect(page.locator('.cmd[open] .code .btn').first()).toContainText('コピーしました');
});

test('確認テスト: 最後まで回答して結果が表示され、履歴に反映される', async ({ page }) => {
  await open(page, 'study');
  await page.getByRole('tab', { name: '確認テスト' }).click();
  for (let i = 0; i < 8; i++) {
    const quiz = page.locator('.quiz');
    await expect(quiz).toBeVisible();
    if (await quiz.locator('.choices').count()) await quiz.locator('.choice button').first().click();
    else if (await quiz.locator('.match').count()) {
      for (const s of await quiz.locator('.match select').all()) await s.selectOption({ index: 1 });
      await quiz.getByRole('button', { name: '答え合わせ' }).click();
    } else if (await quiz.locator('.answer').count()) { await quiz.getByLabel('解答').fill('1'); await quiz.getByRole('button', { name: '答え合わせ' }).click(); }
    else { await quiz.locator('textarea').fill('テスト'); await quiz.getByRole('button', { name: '模範解答と比べる' }).click(); await quiz.getByRole('button', { name: '書けなかった' }).click(); }
    await page.locator('.next').click();
  }
  await expect(page.locator('.stat')).toContainText('/ 8 問正解');
  await open(page, 'history');
  await expect(page.locator('.stats div').nth(3).locator('b')).toHaveText('8');
});

test('設定: ダークモード・書き出し・読み込み・消去', async ({ page }) => {
  await open(page, 'terms/nat');
  await page.getByRole('button', { name: 'ブックマーク' }).click();
  await open(page, 'settings');
  await page.getByLabel('テーマ').selectOption('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(10, 21, 36)');
  const [dl] = await Promise.all([page.waitForEvent('download'), page.getByRole('button', { name: 'JSON ファイルに書き出す' }).click()]);
  const path = await dl.path();
  await page.getByRole('button', { name: '学習データをすべて消去' }).click();
  await page.getByRole('button', { name: '消去する' }).click();
  await expect(page.locator('html')).not.toHaveAttribute('data-theme', 'dark');
  await page.getByLabel('読み込む JSON ファイル').setInputFiles(path!);
  await expect(page.getByRole('status')).toContainText('読み込みました');
  await open(page, 'bookmarks');
  await expect(page.locator('.rows .row-title').first()).toContainText('NAT');
});

test('PWA: Service Worker 登録後はオフラインでも表示できる', async ({ page, context }) => {
  await open(page, '');
  await page.evaluate(async () => { await navigator.serviceWorker.ready; });
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('h1')).toContainText('ネットワークの用語');
  await open(page, 'terms/tcp');
  await expect(page.locator('h1')).toHaveText('TCP');
  await context.setOffline(false);
});
