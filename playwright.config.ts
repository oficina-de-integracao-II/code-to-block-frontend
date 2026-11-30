import { defineConfig, devices } from '@playwright/test';

/** Navegadores suportados. O Edge usa o Chromium, então é coberto por ele. */
const BROWSERS = {
  chromium: devices['Desktop Chrome'],
  firefox: devices['Desktop Firefox'],
};

/** O tamanho do protótipo e o menor em que o layout precisa funcionar. */
const VIEWPORTS = {
  1920: { width: 1920, height: 1080 },
  1280: { width: 1280, height: 720 },
};

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  outputDir: 'test-results',

  use: {
    baseURL: 'http://127.0.0.1:5173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  // Um projeto por navegador e tamanho de tela: `chromium-1920`, `firefox-1280`...
  projects: Object.entries(BROWSERS).flatMap(([browser, device]) =>
    Object.entries(VIEWPORTS).map(([size, viewport]) => {
      const name = `${browser}-${size}`;

      return {
        name,
        use: { ...device, viewport },
        // O RNF01 é medido uma vez só, onde era antes (Chromium em 1280x720):
        // repetir a medição em paralelo só dividiria a máquina.
        testIgnore: name === 'chromium-1280' ? [] : /render-performance/,
      };
    }),
  ),

  webServer: {
    command: 'npm run dev -- --host 127.0.0.1',
    url: 'http://127.0.0.1:5173',
    reuseExistingServer: !process.env.CI,
    timeout: 30_000,
    // O `.env` não vai para o repositório: sem isto, no CI o app chamaria a API
    // no próprio endereço do Vite, e não no que os testes simulam. O client ID do
    // Google é falso: nos testes o script do Google é trocado por um stub.
    env: { VITE_API_URL: 'http://localhost:3000', VITE_GOOGLE_CLIENT_ID: 'client-id-e2e' },
  },
});