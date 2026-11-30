// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { FunctionSummary } from '../functions/functionsApi';
import { buildProjectInput } from './buildProjectInput';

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
  [fn('Andar', 'andar'), fn('Pare', 'pare')].map((item) => [item.nome, item]),
);

describe('buildProjectInput', () => {
  it('guarda o código e os blocos que ele gera, na ordem do código', () => {
    expect(buildProjectInput('Meu robô', 'Andar();\nPare();', CATALOG)).toEqual({
      nome: 'Meu robô',
      codigoFonte: 'Andar();\nPare();',
      estadoBlocos: {
        blocks: {
          languageVersion: 0,
          blocks: [
            { type: 'andar', id: 'call-0' },
            { type: 'pare', id: 'call-1' },
          ],
        },
      },
    });
  });

  it('guarda o código com erros como está, mas só as chamadas válidas viram blocos', () => {
    const input = buildProjectInput('Teste', 'Andar();\nVoar();', CATALOG);

    expect(input.codigoFonte).toBe('Andar();\nVoar();');
    expect(input.estadoBlocos.blocks?.blocks.map((block) => block.type)).toEqual(['andar']);
  });

  it('guarda um projeto vazio sem blocos', () => {
    expect(buildProjectInput('Vazio', '', CATALOG).estadoBlocos).toEqual({});
  });

  it('tira os espaços das pontas do nome', () => {
    expect(buildProjectInput('  Quadrado  ', '', CATALOG).nome).toBe('Quadrado');
  });
});
