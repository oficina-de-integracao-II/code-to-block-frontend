import { expect, test, type Page } from '@playwright/test';
import { GOOGLE_BUTTON, GOOGLE_CREDENTIAL, stubGoogleLogin } from './googleStub';

const API = 'http://localhost:3000';

const user = { id: 1, nome: 'Ana', email: 'ana@email.com', role: 'USER' };

/** Corpos enviados à API de autenticação, por caminho. */
async function mockAuthApi(page: Page) {
  const requests: Record<string, unknown> = {};

  await page.route(`${API}/auth/**`, (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    requests[path] = request.postDataJSON();

    if (path === '/auth/logout') return route.fulfill({ status: 204 });
    return route.fulfill({ json: { accessToken: 'token-e2e', user } });
  });

  return requests;
}

test.beforeEach(async ({ page }) => {
  // A API é simulada: o E2E do CI roda sem o backend.
  await page.route(`${API}/functions`, (route) => route.fulfill({ json: [] }));
  await stubGoogleLogin(page);
});

test('cadastro com e-mail e senha leva à área de trabalho', async ({ page }) => {
  const requests = await mockAuthApi(page);
  await page.goto('/register');

  await page.getByLabel('Nome').fill('Ana');
  await page.getByLabel('E-mail').fill('ana@email.com');
  await page.getByLabel('Senha (mín. 8 caracteres)').fill('senha-segura');
  await page.getByLabel('Confirmar senha').fill('senha-segura');
  await page.getByRole('button', { name: 'Criar conta' }).click();

  await expect(page).toHaveURL(/\/app$/);
  await expect(page.getByRole('region', { name: 'Editor' })).toBeVisible();
  expect(requests['/auth/register']).toEqual({
    nome: 'Ana',
    email: 'ana@email.com',
    senha: 'senha-segura',
  });
});

test('login com e-mail e senha, e sair volta para o login', async ({ page }) => {
  const requests = await mockAuthApi(page);
  await page.goto('/login');

  await page.getByLabel('E-mail').fill('ana@email.com');
  await page.getByLabel('Senha').fill('senha-segura');
  await page.getByRole('button', { name: 'Entrar', exact: true }).click();

  await expect(page).toHaveURL(/\/app$/);
  expect(requests['/auth/login']).toEqual({ email: 'ana@email.com', senha: 'senha-segura' });

  await page.getByRole('button', { name: 'Sair' }).click();
  await expect(page).toHaveURL(/\/login$/);
  await expect(page.getByRole('heading', { name: 'Entrar' })).toBeVisible();
  // A sessão local é limpa mesmo se a chamada falhar: o teste confere que ela foi feita.
  await expect.poll(() => Object.keys(requests)).toContain('/auth/logout');
});

test('login com o Google (stub) leva à área de trabalho', async ({ page }) => {
  const requests = await mockAuthApi(page);
  await page.goto('/login');

  await page.getByRole('button', { name: GOOGLE_BUTTON }).click();

  await expect(page).toHaveURL(/\/app$/);
  expect(requests['/auth/google']).toEqual({ idToken: GOOGLE_CREDENTIAL });
});
