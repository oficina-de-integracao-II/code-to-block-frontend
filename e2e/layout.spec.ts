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
