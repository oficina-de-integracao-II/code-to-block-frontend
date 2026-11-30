import { render } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { WorkspaceState } from '../blocks/types';
import type { FunctionSummary } from '../functions/functionsApi';
import { BlocksThumbnail } from './BlocksThumbnail';

const functions: FunctionSummary[] = [
  ['Andar', 'andar', '#5aa9e6'],
  ['Pare', 'pare', undefined],
].map(([nome, type, colour], index) => ({
  id: index + 1,
  nome: nome!,
  descricao: '',
  codigoArduino: '',
  blocoDefinicao: { type: type!, message0: `${nome}();`, colour },
}));

function stateWith(...types: string[]): WorkspaceState {
  return { blocks: { languageVersion: 0, blocks: types.map((type) => ({ type })) } };
}

/** Blocos da miniatura: texto e cor de fundo de cada um. */
function thumbnailBlocks(state: WorkspaceState) {
  const { container } = render(<BlocksThumbnail state={state} functions={functions} />);
  return [...container.querySelectorAll<HTMLElement>('[style]')].map((block) => [
    block.textContent,
    block.style.backgroundColor,
  ]);
}

describe('BlocksThumbnail', () => {
  it('mostra os primeiros 3 blocos, com o nome e a cor do catálogo', () => {
    expect(thumbnailBlocks(stateWith('andar', 'pare', 'andar', 'pare'))).toEqual([
      ['Andar();', 'rgb(90, 169, 230)'],
      // Sem `colour` no catálogo: cor da categoria "Outras" do protótipo.
      ['Pare();', 'rgb(115, 185, 72)'],
      ['Andar();', 'rgb(90, 169, 230)'],
    ]);
  });

  it('ignora blocos de funções que saíram do catálogo', () => {
    expect(thumbnailBlocks(stateWith('voar', 'pare')).map(([text]) => text)).toEqual(['Pare();']);
  });

  it('não aparece para um projeto sem blocos', () => {
    const { container } = render(<BlocksThumbnail state={{}} functions={functions} />);

    expect(container).toBeEmptyDOMElement();
  });
});
