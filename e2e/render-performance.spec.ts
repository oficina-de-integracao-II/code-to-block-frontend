import { expect, test } from '@playwright/test';

/** RNF01: os blocos aparecem em até 1 segundo depois da digitação. */
const RNF01_LIMIT_MS = 1000;

/** Cenário da issue FE-22: 100 chamadas no editor. */
const CALL_COUNT = 100;

// A API é simulada: o E2E do CI roda sem o backend. Cores das categorias do
// protótipo (componente "Bloco").
const functions = [
  { id: 1, nome: 'Andar', type: 'andar', colour: '#5aa9e6' },
  { id: 2, nome: 'VireEsquerda', type: 'vire_esquerda', colour: '#f7ca1b' },
  { id: 3, nome: 'Pare', type: 'pare', colour: '#f26b6b' },
].map(({ id, nome, type, colour }) => ({
  id,
  nome,
  descricao: '',
  codigoArduino: `void ${nome}() {}`,
  blocoDefinicao: { type, message0: `${nome}();`, colour },
}));

/** Código com as chamadas do catálogo em sequência, uma por linha. */
const code = Array.from(
  { length: CALL_COUNT },
  (_, index) => `${functions[index % functions.length].nome}();`,
).join('\n');

// Sem repetições: no CI, um teste que falha e passa na repetição fica só como
// instável, e o job termina verde mesmo tendo passado do limite.
test.describe.configure({ retries: 0 });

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

test(`${CALL_COUNT} chamadas viram blocos em menos de 1 segundo (RNF01)`, async ({ page }) => {
  await page.goto('/app');

  const panel = page.getByRole('region', { name: 'Painel de blocos' });
  const blocks = panel.locator('.blocklyBlockCanvas > .blocklyBlock');
  const editor = page.getByRole('region', { name: 'Editor' }).locator('.monaco-editor');
  // Mede só a atualização dos blocos: o catálogo, o editor e o Blockly (que é
  // carregado sob demanda) já precisam estar prontos.
  await expect(page.getByRole('region', { name: 'Painel de funções' })).toContainText('Andar');
  await expect(panel.getByTestId('blocks-workspace')).toBeVisible();
  await editor.click();

  // O código entra de uma vez, como ao colar, sem abrir as sugestões no meio.
  await page.keyboard.insertText(code);

  // O tempo conta a partir do fim da digitação: inclui a pausa da sincronização
  // (`SYNC_DELAY_MS`), a leitura do código e a renderização dos blocos.
  const start = performance.now();
  // Se os blocos já estivessem na tela, a medição começaria tarde e passaria
  // sem medir nada: melhor falhar e avisar.
  expect(await blocks.count(), 'os blocos apareceram antes de a medição começar').toBe(0);
  await page.waitForFunction(
    (count) =>
      document.querySelectorAll('[aria-label="Painel de blocos"] .blocklyBlockCanvas > .blocklyBlock')
        .length === count,
    CALL_COUNT,
    // Confere a cada quadro desenhado. O prazo maior que o limite faz a falha
    // mostrar o tempo medido, em vez de só "tempo esgotado".
    { polling: 'raf', timeout: RNF01_LIMIT_MS * 10 },
  );
  const elapsed = Math.round(performance.now() - start);

  // No log da execução (também no CI verde) e no relatório do Playwright, para
  // acompanhar a folga ao longo do tempo.
  const measured = `${elapsed} ms para ${CALL_COUNT} chamadas`;
  console.log(`Tempo até os blocos: ${measured}`);
  test.info().annotations.push({ type: 'Tempo até os blocos', description: measured });
  expect(elapsed, `blocos renderizados em ${elapsed} ms`).toBeLessThan(RNF01_LIMIT_MS);
  await expect(blocks.last()).toContainText('Andar();');
});
