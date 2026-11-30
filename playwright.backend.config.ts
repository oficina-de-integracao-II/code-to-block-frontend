import { defineConfig, devices } from '@playwright/test';
import baseConfig from './playwright.config.ts';

/**
 * Smoke contra o backend real (`npm run test:e2e:backend`), num job separado do
 * CI. Usa o mesmo servidor do app da suíte principal, que aponta para a API em
 * `http://localhost:3000`, mas sem simular a API: o backend precisa estar no ar.
 */
export default defineConfig({
  ...baseConfig,
  // Os arquivos `*.smoke.ts` ficam fora da suíte principal, que só roda `*.spec.ts`.
  testMatch: '**/*.smoke.ts',
  projects: [{ name: 'chromium', use: { ...devices['Desktop Chrome'] } }],
});
