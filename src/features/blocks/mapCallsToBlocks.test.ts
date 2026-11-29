// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { parseCalls } from '../editor/parser';
import type { FunctionSummary } from '../functions/functionsApi';
import { mapCallsToBlocks } from './mapCallsToBlocks';
import { EMPTY_WORKSPACE } from './types';

function fn(nome: string, type: string): FunctionSummary {
  return {
    id: 0,
    nome,
    descricao: '',
    codigoArduino: '',
    blocoDefinicao: { type, message0: `${nome}();` },
  };
}

const CATALOG = new Map(
  [fn('Andar', 'andar'), fn('VireEsquerda', 'vire_esquerda'), fn('Pare', 'pare')].map(
    (item) => [item.nome, item],
  ),
);

/** Tipos dos blocos gerados a partir do código, na ordem da serialização. */
function blockTypes(code: string) {
  return mapCallsToBlocks(parseCalls(code), CATALOG).blocks?.blocks.map((block) => block.type);
}

describe('mapCallsToBlocks', () => {
  it('gera um bloco por chamada, na ordem do código', () => {
    expect(blockTypes('Andar();\nVireEsquerda();\nPare();')).toEqual([
      'andar',
      'vire_esquerda',
      'pare',
    ]);
  });

  it('usa o tipo da definição do catálogo, e não o nome da função', () => {
    expect(blockTypes('VireEsquerda();')).toEqual(['vire_esquerda']);
  });

  it('gera um bloco para cada ocorrência de uma chamada repetida', () => {
    expect(blockTypes('Andar();Andar();Pare();Andar();')).toEqual([
      'andar',
      'andar',
      'pare',
      'andar',
    ]);
  });

  it('devolve o workspace vazio quando não há chamadas', () => {
    expect(mapCallsToBlocks([], CATALOG)).toEqual(EMPTY_WORKSPACE);
    expect(mapCallsToBlocks(parseCalls('// só um comentário'), CATALOG)).toEqual(EMPTY_WORKSPACE);
  });

  it('ignora funções que não estão no catálogo', () => {
    expect(blockTypes('Andar();Pular();Pare();')).toEqual(['andar', 'pare']);
    expect(mapCallsToBlocks(parseCalls('Pular();'), CATALOG)).toEqual(EMPTY_WORKSPACE);
  });

  it('deixa os blocos soltos, sem encadear, para aparecerem separados', () => {
    const state = mapCallsToBlocks(parseCalls('Andar();Pare();'), CATALOG);

    expect(state).toEqual({
      blocks: {
        languageVersion: 0,
        blocks: [
          { type: 'andar', id: 'call-0' },
          { type: 'pare', id: 'call-1' },
        ],
      },
    });
  });
});
