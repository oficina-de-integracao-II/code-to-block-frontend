import { expect, test } from '@playwright/test';

/**
 * Larguras das colunas laterais (funções e blocos) por largura de tela: as do
 * protótipo em 1920 e as mais estreitas em 1280, para o editor ser a maior.
 */
const SIDE_COLUMNS: Record<number, [number, number]> = {
  1920: [340, 480],
  1280: [280, 360],
};

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('code-to-blocks-token', 'token-e2e');
    localStorage.setItem(
      'code-to-blocks-user',
      JSON.stringify({ id: 1, nome: 'Ana', email: 'ana@email.com', role: 'USER' }),
    );
  });
  // A API é simulada: o E2E do CI roda sem o backend.
  await page.route('**/functions', (route) => route.fulfill({ json: [] }));
});

test('as três colunas cabem lado a lado, com o editor como a maior', async ({ page }) => {
  await page.goto('/app');
  const { width } = page.viewportSize()!;

  const [functions, editor, blocks] = await Promise.all(
    ['Painel de funções', 'Editor', 'Painel de blocos'].map(
      async (name) => (await page.getByRole('region', { name }).boundingBox())!,
    ),
  );

  // Na mesma linha, nessa ordem e dentro da tela.
  expect(editor.y).toBe(functions.y);
  expect(blocks.y).toBe(functions.y);
  expect(functions.x + functions.width).toBeLessThan(editor.x);
  expect(editor.x + editor.width).toBeLessThan(blocks.x);
  expect(blocks.x + blocks.width).toBeLessThanOrEqual(width);

  expect([Math.round(functions.width), Math.round(blocks.width)]).toEqual(SIDE_COLUMNS[width]);
  expect(editor.width).toBeGreaterThan(blocks.width);

  // Os botões da barra cabem na tela, e a página não rola para o lado.
  await expect(page.getByRole('button', { name: 'Sair' })).toBeInViewport();
  const scrollWidth = await page.evaluate(() => document.documentElement.scrollWidth);
  expect(scrollWidth).toBe(width);
});

test('um bloco mais largo que o painel rola para o lado até o fim', async ({ page }) => {
  // O nome mais longo que o catálogo aceita: o bloco passa da largura do painel.
  const nome = `Andar${'X'.repeat(95)}`;
  await page.route('**/functions', (route) =>
    route.fulfill({
      json: [
        {
          id: 1,
          nome,
          descricao: '',
          codigoArduino: '',
          blocoDefinicao: { type: 'longo', message0: `${nome}();`, colour: '#5aa9e6' },
        },
      ],
    }),
  );
  await page.goto('/app');

  const panel = page.getByRole('region', { name: 'Painel de blocos' });
  const workspace = panel.getByTestId('blocks-workspace');
  const scrollbar = panel.locator('.blocklyScrollbarHorizontal');
  const block = panel.locator('.blocklyBlockCanvas > .blocklyBlock');
  await expect(page.getByRole('region', { name: 'Painel de funções' })).toContainText(nome);
  // Sem blocos largos, não há barra horizontal.
  await expect(scrollbar).toBeHidden();

  await page.getByRole('region', { name: 'Editor' }).locator('.monaco-editor').click();
  await page.keyboard.insertText(`${nome}();`);
  await expect(block).toHaveCount(1);
  await expect(scrollbar).toBeVisible();

  // Arrasta a barra até o fim: a borda direita do bloco entra no painel. O
  // ponteiro para dentro do painel: no Firefox, sair da página interrompe o arrasto.
  const handle = (await scrollbar.locator('.blocklyScrollbarHandle').boundingBox())!;
  const area = (await workspace.boundingBox())!;
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(area.x + area.width - 2, handle.y + handle.height / 2, { steps: 5 });
  await page.mouse.up();

  await expect(async () => {
    const box = (await block.boundingBox())!;
    expect(box.x + box.width).toBeLessThanOrEqual(area.x + area.width + 2);
  }).toPass();
});
