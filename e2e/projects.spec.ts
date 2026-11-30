import { expect, test, type Page, type Route } from '@playwright/test';

const API = 'http://localhost:3000';

// A API é simulada: o E2E do CI roda sem o backend.
const functions = ['Andar', 'Pare'].map((nome, index) => ({
  id: index + 1,
  nome,
  descricao: '',
  codigoArduino: `void ${nome}() {}`,
  blocoDefinicao: { type: nome.toLowerCase(), message0: `${nome}();`, colour: '#5aa9e6' },
}));

/**
 * Projetos guardados em memória, como no backend: continuam existindo depois
 * de recarregar a página, que é o que o teste quer provar.
 */
async function mockProjectsApi(page: Page) {
  const projects: Record<string, unknown>[] = [];

  // Só o endereço da API: um padrão como `**/projects/*` também pegaria os
  // módulos que o Vite serve de `src/features/projects/`.
  await page.route(`${API}/projects**`, async (route: Route) => {
    const request = route.request();

    if (request.method() === 'POST') {
      const now = new Date().toISOString();
      const created = { id: projects.length + 1, ...request.postDataJSON(), criadoEm: now };
      projects.unshift({ ...created, atualizadoEm: now });
      return route.fulfill({ status: 201, json: projects[0] });
    }

    const url = new URL(request.url());
    const page = Number(url.searchParams.get('page'));
    const limit = Number(url.searchParams.get('limit'));
    const items = projects.slice((page - 1) * limit, page * limit);
    return route.fulfill({ json: { items, page, limit, total: projects.length } });
  });
}

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('code-to-blocks-token', 'token-e2e');
    localStorage.setItem(
      'code-to-blocks-user',
      JSON.stringify({ id: 1, nome: 'Ana', email: 'ana@email.com', role: 'USER' }),
    );
  });
  await page.route(`${API}/functions`, (route) => route.fulfill({ json: functions }));
  await mockProjectsApi(page);
});

test('salvar, recarregar a página e abrir o projeto', async ({ page }) => {
  await page.goto('/app');

  const editor = page.getByRole('region', { name: 'Editor' }).locator('.monaco-editor');
  const blocks = page
    .getByRole('region', { name: 'Painel de blocos' })
    .locator('.blocklyBlockCanvas > .blocklyBlock');
  await expect(page.getByRole('region', { name: 'Painel de funções' })).toContainText('Andar');

  // Guarda o projeto.
  await editor.click();
  // Linha a linha: no Firefox, o `insertText` do Playwright com quebras de linha
  // duplica o texto no Monaco. Não é defeito do app: colar de verdade (Ctrl+V) um
  // código de várias linhas funciona nos dois navegadores.
  await page.keyboard.type('Andar();');
  await page.keyboard.press('Enter');
  await page.keyboard.type('Pare();');
  await page.getByRole('button', { name: 'Guardar' }).click();
  await page.getByLabel('Nome do projeto').fill('Meu robô');
  await page.getByRole('dialog').getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByText('Pronto! Projeto guardado.')).toBeVisible();

  // Recarregar começa do zero: editor e blocos vazios.
  await page.reload();
  await expect(page.getByText('Projeto sem nome')).toBeVisible();
  await expect(blocks).toHaveCount(0);
  // O Monaco volta a ser carregado sob demanda: espera o editor antes de abrir o
  // projeto. No servidor de desenvolvimento, com vários navegadores em paralelo,
  // isso pode passar dos 5 s padrão de uma asserção.
  await expect(editor).toBeVisible({ timeout: 15_000 });

  // Abre o projeto guardado.
  await page.getByRole('button', { name: 'Projetos' }).click();
  const dialog = page.getByRole('dialog', { name: 'Meus projetos' });
  await expect(dialog).toContainText('Meu robô');
  await expect(dialog).toContainText('atualizado agora');
  await dialog.getByRole('button', { name: 'Abrir "Meu robô"' }).click();

  await expect(page.getByText('Meu robô')).toBeVisible();
  await expect(editor).toContainText('Andar();');
  await expect(editor).toContainText('Pare();');
  await expect(blocks).toHaveCount(2);
  await expect(blocks.first()).toContainText('Andar();');
  await expect(page.getByText('Você mudou coisas e ainda não guardou.')).toHaveCount(0);
});
