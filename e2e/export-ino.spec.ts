import { readFile } from 'node:fs/promises';
import { expect, test } from '@playwright/test';

// A API é simulada: o E2E do CI roda sem o backend.
const functions = [
  {
    id: 1,
    nome: 'Andar',
    descricao: 'Move o robô para frente.',
    codigoArduino: '\n      void Andar() {\n        analogWrite(5, 128);\n      }',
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

test('exporta o código como arquivo .ino', async ({ page }) => {
  await page.goto('/');

  const exportar = page.getByRole('button', { name: 'Exportar .ino' });
  await expect(page.getByRole('region', { name: 'Painel de funções' })).toContainText('Andar');
  await expect(exportar).toBeDisabled();

  await page.getByRole('region', { name: 'Editor' }).locator('.monaco-editor').click();
  await page.keyboard.type('Andar(); Pare(); Andar();');
  await expect(exportar).toBeEnabled();

  const [download] = await Promise.all([page.waitForEvent('download'), exportar.click()]);
  const content = await readFile(await download.path(), 'utf8');

  expect(download.suggestedFilename()).toBe('projeto.ino');
  expect(content.match(/void Andar\(\)/g)).toHaveLength(1);
  expect(content).toContain('void Andar() {\n  analogWrite(5, 128);\n}');
  expect(content).toContain('void setup() {\n  pinMode(5, OUTPUT);\n  pinMode(6, OUTPUT);\n}');
  expect(content).toContain('void loop() {\n  Andar();\n  Pare();\n  Andar();\n}');
});
