import { expect, test } from '@playwright/test';
import { stubGoogleLogin } from './googleStub';

test('a página inicial carrega', async ({ page }) => {
  // Sem sessão, a página inicial leva ao login, que mostra o botão do Google.
  await stubGoogleLogin(page);
  await page.goto('/');

  await expect(page.locator('#root')).toBeVisible();
});