import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as Blockly from 'blockly/core';
import { describe, expect, it, vi } from 'vitest';
import { CodeEditor } from '../editor/CodeEditor';
import { EditorProvider } from '../editor/EditorProvider';
import { FunctionsContext, type FunctionsContextValue } from '../functions/FunctionsContext';
import type { FunctionSummary } from '../functions/functionsApi';
import { SyncedBlocksPanel } from './SyncedBlocksPanel';

/** Limite do RNF01 entre o fim da digitação e a atualização dos blocos. */
const RNF01 = { timeout: 1000 };

function fn(nome: string, type: string): FunctionSummary {
  return {
    id: 0,
    nome,
    descricao: '',
    codigoArduino: '',
    blocoDefinicao: { type, message0: `${nome}();`, previousStatement: null, nextStatement: null },
  };
}

function catalog(functions: FunctionSummary[], loading = false): FunctionsContextValue {
  return {
    functions,
    functionsByName: new Map(functions.map((item) => [item.nome, item])),
    loading,
    error: null,
    reload: () => {},
  };
}

const loaded = catalog([fn('Andar', 'andar'), fn('Pare', 'pare')]);

/** Editor e painel de blocos juntos, como na área de trabalho. */
async function renderWorkspace(value = loaded) {
  const ui = (current: FunctionsContextValue) => (
    <FunctionsContext.Provider value={current}>
      <EditorProvider>
        <CodeEditor />
        <SyncedBlocksPanel />
      </EditorProvider>
    </FunctionsContext.Provider>
  );
  const { rerender } = render(ui(value));
  await screen.findByTestId('blocks-workspace');

  return {
    user: userEvent.setup(),
    editor: screen.getByRole('textbox', { name: 'Editor de código' }),
    changeCatalog: (next: FunctionsContextValue) => rerender(ui(next)),
  };
}

function workspace() {
  return Blockly.getMainWorkspace() as Blockly.WorkspaceSvg;
}

/** Textos dos blocos exibidos, de cima para baixo. */
function blockTexts() {
  return workspace()
    .getTopBlocks(true)
    .map((block) => block.inputList[0].fieldRow.map((field) => field.getText()).join(''));
}

function expectBlocks(texts: string[]) {
  return waitFor(() => expect(blockTexts()).toEqual(texts), RNF01);
}

function markers() {
  return within(screen.getByRole('list', { name: 'Marcadores de erro' }))
    .queryAllByRole('listitem')
    .map((item) => item.textContent);
}

const EMPTY_HINT = 'Escreva um comando e o bloco aparece aqui!';

describe('SyncedBlocksPanel', () => {
  it('mostra o bloco ao digitar a chamada e o remove ao apagá-la', async () => {
    const { user, editor } = await renderWorkspace();

    await user.type(editor, 'Andar();');
    await expectBlocks(['Andar();']);
    expect(screen.queryByText(EMPTY_HINT)).not.toBeInTheDocument();

    await user.type(editor, '{Enter}Pare();');
    await expectBlocks(['Andar();', 'Pare();']);

    await user.clear(editor);
    await user.type(editor, 'Pare();');
    await expectBlocks(['Pare();']);

    await user.clear(editor);
    await expectBlocks([]);
    expect(screen.getByText(EMPTY_HINT)).toBeInTheDocument();
  });

  it('mantém os blocos válidos e marca os erros no editor', async () => {
    const { user, editor } = await renderWorkspace();

    await user.type(editor, 'Andar();{Enter}Voar();{Enter}Pare(){Enter}Pare();');

    await expectBlocks(['Andar();', 'Pare();']);
    expect(markers()).toEqual([
      expect.stringContaining('não conheço "Voar"'),
      expect.stringContaining('Faltou o ";"'),
    ]);
  });

  it('não recarrega o workspace quando os blocos continuam os mesmos', async () => {
    const { user, editor } = await renderWorkspace();
    await user.type(editor, 'Andar();');
    await expectBlocks(['Andar();']);
    const [block] = workspace().getTopBlocks(false);
    const load = vi.spyOn(Blockly.serialization.workspaces, 'load');

    await user.type(editor, '{Enter}// um comentário');
    // Espera passar o debounce antes de conferir que nada foi recarregado.
    await new Promise((resolve) => setTimeout(resolve, 500));

    expect(load).not.toHaveBeenCalled();
    expect(workspace().getTopBlocks(false)[0]).toBe(block);
    load.mockRestore();
  });

  it('mostra os blocos do código já escrito quando o catálogo termina de carregar', async () => {
    const { user, editor, changeCatalog } = await renderWorkspace(catalog([], true));
    await user.type(editor, 'Andar();');

    changeCatalog(loaded);

    await expectBlocks(['Andar();']);
  });
});
