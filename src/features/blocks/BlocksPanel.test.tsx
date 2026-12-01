import { render, screen, waitFor, within } from '@testing-library/react';
import * as Blockly from 'blockly/core';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { parseCalls } from '../editor/parser';
import { FunctionsContext, type FunctionsContextValue } from '../functions/FunctionsContext';
import type { FunctionSummary } from '../functions/functionsApi';
import { BlocksPanel } from './BlocksPanel';

function fn(nome: string, type: string): FunctionSummary {
  return {
    id: 0,
    nome,
    descricao: '',
    codigoArduino: '',
    blocoDefinicao: { type, message0: `${nome}();`, previousStatement: null, nextStatement: null },
  };
}

const functions = [fn('Andar', 'andar'), fn('Pare', 'pare')];

const catalog: FunctionsContextValue = {
  functions,
  functionsByName: new Map(functions.map((item) => [item.nome, item])),
  loading: false,
  error: null,
  reload: () => {},
};

function renderPanel(code?: string, value = catalog) {
  return render(
    <FunctionsContext.Provider value={value}>
      <BlocksPanel calls={code === undefined ? undefined : parseCalls(code)} />
    </FunctionsContext.Provider>,
  );
}

/** Textos dos blocos exibidos, de cima para baixo. */
function blockTexts() {
  const workspace = Blockly.getMainWorkspace() as Blockly.WorkspaceSvg;
  return workspace
    .getTopBlocks(true)
    .map((block) => block.inputList[0].fieldRow.map((field) => field.getText()).join(''));
}

describe('BlocksPanel', () => {
  it('mostra o cabeçalho de somente leitura e o aviso de painel vazio', async () => {
    renderPanel();

    const panel = screen.getByRole('region', { name: 'Painel de blocos' });
    expect(within(panel).getByRole('heading', { name: 'Blocos' })).toBeInTheDocument();
    expect(within(panel).getByText('Aqui você só olha os blocos')).toBeInTheDocument();
    expect(
      within(panel).getByText('Escreva um comando e o bloco aparece aqui!'),
    ).toBeInTheDocument();
    // O Blockly é carregado sob demanda e cria o workspace dentro do painel.
    expect(await within(panel).findByTestId('blocks-workspace')).toBeInTheDocument();
  });

  it('renderiza um bloco por chamada do código, na ordem do editor', async () => {
    renderPanel('Andar();\nPare();\nAndar();');

    expect(await screen.findByTestId('blocks-workspace')).toBeInTheDocument();
    await waitFor(() => expect(blockTexts()).toEqual(['Andar();', 'Pare();', 'Andar();']));
    expect(
      screen.queryByText('Escreva um comando e o bloco aparece aqui!'),
    ).not.toBeInTheDocument();
  });

  it('uma definição com erro no catálogo não derruba os outros blocos', async () => {
    // O registro avisa no console sobre a definição com erro; silencia nos testes.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    onTestFinished(() => consoleError.mockRestore());
    // `%1` sem `args0`: o Blockly não consegue montar o bloco.
    const broken = {
      ...fn('Girar', 'girar'),
      blocoDefinicao: { type: 'girar', message0: 'Girar %1' },
    };
    const withBroken = [...functions, broken];

    renderPanel('Andar();Girar();Pare();', {
      ...catalog,
      functions: withBroken,
      functionsByName: new Map(withBroken.map((item) => [item.nome, item])),
    });

    expect(await screen.findByTestId('blocks-workspace')).toBeInTheDocument();
    await waitFor(() => expect(blockTexts()).toEqual(['Andar();', 'Pare();']));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('mantém o aviso de painel vazio quando nenhuma chamada está no catálogo', async () => {
    renderPanel('Pular();');

    expect(await screen.findByTestId('blocks-workspace')).toBeInTheDocument();
    expect(screen.getByText('Escreva um comando e o bloco aparece aqui!')).toBeInTheDocument();
    expect(blockTexts()).toEqual([]);
  });
});
