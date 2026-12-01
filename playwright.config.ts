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

/**
 * Endereço do app nos testes: uma porta só deles, para não reaproveitar um
 * `npm run dev` aberto na 5173, que teria as variáveis do `.env` e não as dos testes.
 */
const E2E_URL = 'http://127.0.0.1:5174';

/** Teste de desempenho do RNF01, que roda num projeto só dele. */
const PERFORMANCE_TEST = /render-performance/;

/** Um projeto por navegador e tamanho de tela: `chromium-1920`, `firefox-1280`... */
const BROWSER_PROJECTS = Object.entries(BROWSERS).flatMap(([browser, device]) =>
  Object.entries(VIEWPORTS).map(([size, viewport]) => ({
    name: `${browser}-${size}`,
    use: { ...device, viewport },
    testIgnore: PERFORMANCE_TEST,
  })),
);

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 2 : 0,
  // No CI, um teste que só passa na repetição reprova o job: a suíte precisa ser
  // estável. As repetições continuam, para o relatório mostrar o que oscilou.
  failOnFlakyTests: Boolean(process.env.CI),
  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
  ],
  outputDir: 'test-results',

  use: {
    baseURL: E2E_URL,
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },

  projects: [
    ...BROWSER_PROJECTS,
    {
      // O RNF01 é medido no Chromium em 1280x720 e sozinho na máquina: o projeto
      // só começa quando os outros terminam. Em paralelo com eles, a disputa pela
      // máquina mudaria o tempo sem o app ter piorado.
      name: 'desempenho',
      use: { ...BROWSERS.chromium, viewport: VIEWPORTS[1280] },
      testMatch: PERFORMANCE_TEST,
      dependencies: BROWSER_PROJECTS.map(({ name }) => name),
    },
  ],

  webServer: {
    command: 'npm run dev -- --host 127.0.0.1 --port 5174 --strictPort',
    url: E2E_URL,
    // Sempre um servidor novo, com as variáveis abaixo.
    reuseExistingServer: false,
    timeout: 30_000,
    // O `.env` não vai para o repositório: sem isto, no CI o app chamaria a API
    // no próprio endereço do Vite, e não no que os testes simulam. O client ID do
    // Google é falso: nos testes o script do Google é trocado por um stub.
    env: { VITE_API_URL: 'http://localhost:3000', VITE_GOOGLE_CLIENT_ID: 'client-id-e2e' },
  },
});