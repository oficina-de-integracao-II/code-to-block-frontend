import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as Blockly from 'blockly/core';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { CodeEditor } from '../editor/CodeEditor';
import { useEditor } from '../editor/EditorContext';
import { EditorProvider } from '../editor/EditorProvider';
import { FunctionsContext, type FunctionsContextValue } from '../functions/FunctionsContext';
import type { FunctionSummary } from '../functions/functionsApi';
import { TRACED_CLASS } from './BlocksWorkspace';
import { SyncedBlocksPanel } from './SyncedBlocksPanel';

function fn(nome: string, type: string): FunctionSummary {
  return {
    id: 0,
    nome,
    descricao: '',
    codigoArduino: '',
    blocoDefinicao: { type, message0: `${nome}();`, previousStatement: null, nextStatement: null },
  };
}

const defaultFunctions = [fn('Andar', 'andar'), fn('Pare', 'pare')];

/** Faz o papel do painel de funções, que insere a chamada no editor. */
function InsertButton() {
  const { insertFunctionCall } = useEditor();
  return (
    <button type="button" onClick={() => insertFunctionCall('Pare')}>
      Inserir
    </button>
  );
}

/** Linha 1: Andar; linha 2: comentário; linha 3: Pare e Andar; linha 4: vazia. */
const CODE = 'Andar();\n// volta\nPare(); Andar();\n';

/** Editor e painel de blocos juntos, com o código já digitado. */
async function renderWorkspace(code = CODE, blocks = 3, functions = defaultFunctions) {
  const catalog: FunctionsContextValue = {
    functions,
    functionsByName: new Map(functions.map((item) => [item.nome, item])),
    loading: false,
    error: null,
    reload: () => {},
  };
  render(
    <FunctionsContext.Provider value={catalog}>
      <EditorProvider>
        <button type="button">Fora</button>
        <InsertButton />
        <CodeEditor />
        <SyncedBlocksPanel />
      </EditorProvider>
    </FunctionsContext.Provider>,
  );
  await screen.findByTestId('blocks-workspace');
  const user = userEvent.setup();
  const editor = screen.getByRole<HTMLTextAreaElement>('textbox', { name: 'Editor de código' });

  await user.type(editor, code);
  await waitFor(() => expect(allBlocks()).toHaveLength(blocks));

  return { user, editor };
}

function allBlocks() {
  return (Blockly.getMainWorkspace() as Blockly.WorkspaceSvg).getTopBlocks(true);
}

/** Posições (de cima para baixo, a partir de 0) dos blocos destacados. */
function tracedBlocks() {
  return allBlocks().flatMap((block, index) =>
    block.getSvgRoot().classList.contains(TRACED_CLASS) ? [index] : [],
  );
}

function expectTracedBlocks(indexes: number[]) {
  return waitFor(() => expect(tracedBlocks()).toEqual(indexes));
}

/** Linhas destacadas no editor, como `inicial-final`. */
function tracedLines() {
  return within(screen.getByRole('list', { name: 'Linhas destacadas' }))
    .queryAllByRole('listitem')
    .map((item) => item.textContent);
}

function expectTracedLines(lines: string[]) {
  return waitFor(() => expect(tracedLines()).toEqual(lines));
}

/** Pressiona e solta o ponteiro, andando `distance` pixels entre os dois. */
function press(target: Element, distance = 0) {
  fireEvent.pointerDown(target, { pointerId: 1, button: 0, clientX: 10, clientY: 10 });
  fireEvent.pointerUp(target, { pointerId: 1, button: 0, clientX: 10, clientY: 10 + distance });
}

function blockShape(index: number) {
  return allBlocks()[index].getSvgRoot().querySelector('.blocklyPath')!;
}

function clickBlock(index: number) {
  press(blockShape(index));
}

/** Move o cursor para o início da linha, com um clique no editor. */
async function moveCursorToLine(
  user: ReturnType<typeof userEvent.setup>,
  editor: HTMLTextAreaElement,
  line: number,
) {
  const offset = editor.value.split('\n').slice(0, line - 1).join('\n').length;
  await user.pointer({ target: editor, offset: line === 1 ? 0 : offset + 1, keys: '[MouseLeft]' });
}

describe('Rastreabilidade bloco ↔ linha', () => {
  it('destaca no editor a linha do bloco clicado', async () => {
    await renderWorkspace();

    clickBlock(1);
    await expectTracedLines(['3-3']);
    await expectTracedBlocks([1]);

    // Outro bloco troca a seleção.
    clickBlock(0);
    await expectTracedLines(['1-1']);
    await expectTracedBlocks([0]);
  });

  it('arrastar para rolar o painel não muda a seleção', async () => {
    await renderWorkspace();
    clickBlock(0);
    await expectTracedLines(['1-1']);

    press(blockShape(1), 40);
    press(document.querySelector('.blocklyMainBackground')!, 40);

    expect(tracedLines()).toEqual(['1-1']);
    expect(tracedBlocks()).toEqual([0]);
  });

  it.each([
    ['com o botão direito num bloco', () => blockShape(1), 2],
    [
      'na barra de rolagem',
      () => document.querySelector('.blocklyScrollbarVertical .blocklyScrollbarHandle')!,
      0,
    ],
  ])('clicar %s não muda a seleção', async (_where, target, button) => {
    await renderWorkspace();
    clickBlock(0);
    await expectTracedLines(['1-1']);

    fireEvent.pointerDown(target(), { pointerId: 1, button });
    fireEvent.pointerUp(target(), { pointerId: 1, button });

    expect(tracedLines()).toEqual(['1-1']);
  });

  it('ao inserir uma função pelo painel, destaca o bloco da linha do cursor', async () => {
    const { user } = await renderWorkspace('Andar();\n', 1);
    clickBlock(0);

    // O foco volta ao editor depois da inserção, na linha do novo comando.
    await user.click(screen.getByRole('button', { name: 'Inserir' }));

    await waitFor(() => expect(allBlocks()).toHaveLength(2));
    await expectTracedBlocks([1]);
    expect(tracedLines()).toEqual([]);
  });

  it('destaca todas as linhas de uma chamada quebrada em várias', async () => {
    await renderWorkspace('Andar();\nPare(\n);', 2);

    clickBlock(1);

    await expectTracedLines(['2-3']);
  });

  it('destaca os blocos da linha em que está o cursor', async () => {
    const { user, editor } = await renderWorkspace();

    await moveCursorToLine(user, editor, 1);
    await expectTracedBlocks([0]);

    // Duas chamadas na mesma linha: os dois blocos.
    await moveCursorToLine(user, editor, 3);
    await expectTracedBlocks([1, 2]);

    // Linha sem chamada: nenhum bloco.
    await moveCursorToLine(user, editor, 2);
    await expectTracedBlocks([]);
    // O cursor não destaca linhas: isso é feito só pelo clique no bloco.
    expect(tracedLines()).toEqual([]);
  });

  it('remove o destaque do bloco quando o editor perde o foco', async () => {
    const { user, editor } = await renderWorkspace();
    await moveCursorToLine(user, editor, 1);
    await expectTracedBlocks([0]);

    await user.click(screen.getByRole('button', { name: 'Fora' }));

    await expectTracedBlocks([]);
  });

  it.each([
    ['fora do painel', () => screen.getByRole('button', { name: 'Fora' })],
    ['no cabeçalho do painel', () => screen.getByRole('heading', { name: 'Blocos' })],
    ['na área vazia do painel', () => document.querySelector('.blocklyMainBackground')!],
  ])('encerra a seleção do bloco ao clicar %s', async (_where, target) => {
    await renderWorkspace();
    clickBlock(0);
    await expectTracedLines(['1-1']);

    press(target());

    await expectTracedLines([]);
    await expectTracedBlocks([]);
  });

  it('voltar ao editor troca a seleção do bloco pela linha do cursor', async () => {
    const { user, editor } = await renderWorkspace();
    clickBlock(0);
    await expectTracedLines(['1-1']);

    await moveCursorToLine(user, editor, 3);

    await expectTracedLines([]);
    await expectTracedBlocks([1, 2]);
  });

  it('liga o bloco à linha certa mesmo com um bloco inválido de fora do painel', async () => {
    // O registro avisa no console sobre a definição com erro; silencia no teste.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    onTestFinished(() => consoleError.mockRestore());
    const broken = { ...fn('Girar', 'girar'), blocoDefinicao: { type: 'girar', message0: '%1' } };
    const { user, editor } = await renderWorkspace('Girar();\nAndar();\nPare();', 2, [
      ...defaultFunctions,
      broken,
    ]);

    clickBlock(0);
    await expectTracedLines(['2-2']);

    await moveCursorToLine(user, editor, 3);
    await expectTracedBlocks([1]);
  });
});
