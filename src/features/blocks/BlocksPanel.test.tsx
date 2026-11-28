import { render, screen, within } from '@testing-library/react';
import * as Blockly from 'blockly/core';
import { beforeAll, describe, expect, it } from 'vitest';
import { BlocksPanel } from './BlocksPanel';

beforeAll(() => {
  Blockly.common.defineBlocksWithJsonArray([
    { type: 'andar', message0: 'Andar();', previousStatement: null, nextStatement: null },
  ]);
});

describe('BlocksPanel', () => {
  it('mostra o cabeçalho de somente leitura e o aviso de painel vazio', async () => {
    render(<BlocksPanel />);

    const panel = screen.getByRole('region', { name: 'Painel de blocos' });
    expect(within(panel).getByRole('heading', { name: 'Blocos' })).toBeInTheDocument();
    expect(within(panel).getByText('Aqui você só olha os blocos')).toBeInTheDocument();
    expect(
      within(panel).getByText('Escreva um comando e o bloco aparece aqui!'),
    ).toBeInTheDocument();
    // O Blockly é carregado sob demanda e cria o workspace dentro do painel.
    expect(await within(panel).findByTestId('blocks-workspace')).toBeInTheDocument();
  });

  it('esconde o aviso de painel vazio quando há blocos', async () => {
    render(
      <BlocksPanel state={{ blocks: { languageVersion: 0, blocks: [{ type: 'andar' }] } }} />,
    );

    expect(await screen.findByTestId('blocks-workspace')).toBeInTheDocument();
    expect(
      screen.queryByText('Escreva um comando e o bloco aparece aqui!'),
    ).not.toBeInTheDocument();
  });
});
