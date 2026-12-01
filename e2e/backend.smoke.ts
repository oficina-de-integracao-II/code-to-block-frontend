import { expect, test } from '@playwright/test';

/**
 * Fluxo principal contra o backend real, sem API simulada: cadastro, catálogo
 * do seed, blocos e projeto guardado no banco. Roda com `npm run test:e2e:backend`.
 */
test('cadastro, catálogo, blocos e projeto com o backend real', async ({ page }) => {
  // E-mail novo a cada execução: o cadastro recusa um e-mail repetido (409).
  const email = `smoke-${Date.now()}@code-to-blocks.test`;

  await page.goto('/register');
  await page.getByLabel('Nome').fill('Smoke E2E');
  await page.getByLabel('E-mail').fill(email);
  await page.getByLabel('Senha (mín. 8 caracteres)').fill('senha-do-smoke');
  await page.getByLabel('Confirmar senha').fill('senha-do-smoke');
  await page.getByRole('button', { name: 'Criar conta' }).click();

  // O catálogo vem do seed do backend.
  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole('region', { name: 'Painel de funções' })).toContainText('Andar');

  const editor = page.getByRole('region', { name: 'Editor' }).locator('.monaco-editor');
  const blocks = page
    .getByRole('region', { name: 'Painel de blocos' })
    .locator('.blocklyBlockCanvas > .blocklyBlock');
  await editor.click();
  await page.keyboard.type('Andar();');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Pare();');
  await expect(blocks).toHaveCount(2);

  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.getByLabel('Nome do projeto').fill('Smoke');
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Pronto! Projeto guardado.')).toBeVisible();

  // Depois de recarregar, o projeto vem do banco.
  await page.reload();
  await expect(blocks).toHaveCount(0);
  // O Monaco volta a ser carregado sob demanda: espera o editor antes de abrir o
  // projeto. No servidor de desenvolvimento, com vários navegadores em paralelo,
  // isso pode passar dos 5 s padrão de uma asserção.
  await expect(editor).toBeVisible({ timeout: 15_000 });
  await page.getByRole('button', { name: 'Projetos' }).click();
  const dialog = page.getByRole('dialog', { name: 'Meus projetos' });
  // A miniatura do cartão vem do `estadoBlocos` guardado, e não do código: confere
  // que o estado dos blocos também foi salvo no banco.
  const card = dialog.getByRole('listitem').filter({ hasText: 'Smoke' });
  await expect(card).toContainText('Andar();');
  await expect(card).toContainText('Pare();');
  await card.getByRole('button', { name: 'Abrir "Smoke"' }).click();

  await expect(editor).toContainText('Andar();');
  await expect(editor).toContainText('Pare();');
  await expect(blocks).toHaveCount(2);
});
