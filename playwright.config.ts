import { defineConfig } from '@playwright/test';

// 既定では Playwright が管理する Chromium を使います (初回は `npx playwright install chromium`)。
// 別のブラウザー実行ファイルを使う場合は環境変数 PW_CHROME にパスを指定します。
const executablePath = process.env.PW_CHROME || undefined;

export default defineConfig({
  testDir: 'e2e',
  timeout: 60_000,
  fullyParallel: true,
  reporter: [['list']],
  use: { baseURL: 'http://localhost:4173/netatlas/', launchOptions: { executablePath }, locale: 'ja-JP' },
  webServer: { command: 'node e2e/serve.mjs', url: 'http://localhost:4173/netatlas/', reuseExistingServer: true },
  projects: [
    { name: 'pc', use: { viewport: { width: 1280, height: 800 } } },
    { name: 'tablet', use: { viewport: { width: 820, height: 1180 } } },
    { name: 'phone', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true } },
  ],
});
