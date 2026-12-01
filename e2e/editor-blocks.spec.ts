import { expect, test } from '@playwright/test';

// A API é simulada: o E2E do CI roda sem o backend.
const functions = [
  {
    id: 1,
    nome: 'Andar',
    descricao: 'Move o robô para frente.',
    codigoArduino: 'void Andar() {}',
    blocoDefinicao: { type: 'andar', message0: 'Andar();', colour: '#ffd966' },
  },
  {
    id: 2,
    nome: 'Pare',
    descricao: 'Para o robô.',
    codigoArduino: 'void Pare() {}',
    blocoDefinicao: { type: 'pare', message0: 'Pare();', colour: '#ffd966' },
  },
];

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('code-to-blocks-token', 'token-e2e');
    localStorage.setItem(
      'code-to-blocks-user',
      JSON.stringify({ id: 1, nome: 'Ana', email: 'ana@email.com', role: 'USER' }),
    );
  });
  await page.route('**/functions', (route) => route.fulfill({ json: functions }));
});

test('digitar no editor atualiza os blocos', async ({ page }) => {
  await page.goto('/');

  const panel = page.getByRole('region', { name: 'Painel de blocos' });
  const blocks = panel.locator('.blocklyBlockCanvas .blocklyBlock');
  const editor = page.getByRole('region', { name: 'Editor' }).locator('.monaco-editor');
  // Garante que o catálogo chegou antes de digitar.
  await expect(page.getByRole('region', { name: 'Painel de funções' })).toContainText('Andar');

  await editor.click();
  await page.keyboard.type('Andar();');

  // Limite do RNF01: até 1 segundo depois da digitação.
  await expect(blocks).toHaveCount(1, { timeout: 1000 });
  await expect(blocks.first()).toContainText('Andar();');

  // Um comando com erro não remove os blocos válidos.
  await page.keyboard.press('Enter');
  await page.keyboard.type('Voar();');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Pare();');

  await expect(blocks).toHaveCount(2, { timeout: 1000 });
  await expect(page.locator('.squiggly-warning')).toHaveCount(1);

  // Apagar a chamada remove o bloco correspondente.
  for (let i = 0; i < 'Pare();'.length; i += 1) {
    await page.keyboard.press('Backspace');
  }

  await expect(blocks).toHaveCount(1, { timeout: 1000 });
  await expect(blocks.first()).toContainText('Andar();');
  await expect(panel).not.toContainText('Pare();');
});

test('bloco e linha ficam ligados nos dois sentidos', async ({ page }) => {
  await page.goto('/app');

  const panel = page.getByRole('region', { name: 'Painel de blocos' });
  const blocks = panel.locator('.blocklyBlockCanvas .blocklyBlock');
  const traced = panel.locator('.blocklyBlock.code-to-blocks-traced');
  const editor = page.getByRole('region', { name: 'Editor' }).locator('.monaco-editor');
  const tracedLine = editor.locator('.code-to-blocks-traced-line');
  await expect(page.getByRole('region', { name: 'Painel de funções' })).toContainText('Andar');

  await editor.click();
  await page.keyboard.type('Andar();');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Pare();');
  await expect(blocks).toHaveCount(2);

  // O cursor está na segunda linha.
  await expect(traced).toHaveText('Pare();');
  await page.keyboard.press('ArrowUp');
  await expect(traced).toHaveText('Andar();');

  // Clicar no bloco destaca a linha dele no editor.
  await blocks.nth(1).click();
  await expect(traced).toHaveText('Pare();');
  await expect(tracedLine).toHaveCount(1);
  const lineBox = (await tracedLine.boundingBox())!;
  const textBox = (await editor.locator('.view-line', { hasText: 'Pare' }).boundingBox())!;
  expect(Math.abs(lineBox.y - textBox.y)).toBeLessThan(2);

  // Clicar fora remove os dois destaques.
  await page.getByRole('heading', { name: 'Code to Blocks' }).click();
  await expect(tracedLine).toHaveCount(0);
  await expect(traced).toHaveCount(0);

  // Clicar na área vazia do painel também.
  await blocks.first().click();
  await expect(tracedLine).toHaveCount(1);
  const workspace = (await panel.getByTestId('blocks-workspace').boundingBox())!;
  await page.mouse.click(workspace.x + workspace.width / 2, workspace.y + workspace.height - 20);
  await expect(tracedLine).toHaveCount(0);
  await expect(traced).toHaveCount(0);
});
