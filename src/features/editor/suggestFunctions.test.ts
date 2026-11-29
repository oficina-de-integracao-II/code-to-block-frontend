// @vitest-environment node
import { describe, expect, it } from 'vitest';
import type { FunctionSummary } from '../functions/functionsApi';
import { findSuggestionTarget, suggestFunctions } from './suggestFunctions';

function fn(nome: string, descricao = `Descrição de ${nome}.`): FunctionSummary {
  return {
    id: 0,
    nome,
    descricao,
    codigoArduino: '',
    blocoDefinicao: { type: nome, message0: nome },
  };
}

const CATALOG = [
  fn('Andar'),
  fn('VireEsquerda', 'Gira o robô 90° para a esquerda.'),
  fn('VireDireita', 'Gira o robô 90° para a direita.'),
  fn('Pare'),
];

const names = (typed: string) => suggestFunctions(CATALOG, typed).map((item) => item.name);

const isFunctionName = (name: string) => CATALOG.some((fn) => fn.nome === name);
const target = (textBeforeCursor: string, restOfLine: string) =>
  findSuggestionTarget(textBeforeCursor, restOfLine, isFunctionName);

describe('suggestFunctions', () => {
  it('sugere as funções que começam pelo texto digitado, na ordem do catálogo', () => {
    expect(names('Vire')).toEqual(['VireEsquerda', 'VireDireita']);
  });

  it('ignora maiúsculas e minúsculas', () => {
    expect(names('vire')).toEqual(['VireEsquerda', 'VireDireita']);
    expect(names('PA')).toEqual(['Pare']);
  });

  it('não sugere funções que só contêm o texto no meio do nome', () => {
    expect(names('Direita')).toEqual([]);
  });

  it('sugere todas as funções quando nada foi digitado', () => {
    expect(names('')).toEqual(['Andar', 'VireEsquerda', 'VireDireita', 'Pare']);
  });

  it('não sugere nada com o catálogo vazio', () => {
    expect(suggestFunctions([], 'An')).toEqual([]);
  });

  it('traz a descrição e o texto "Nome();" de cada função', () => {
    expect(suggestFunctions(CATALOG, 'VireE')).toEqual([
      {
        name: 'VireEsquerda',
        description: 'Gira o robô 90° para a esquerda.',
        insertText: 'VireEsquerda();',
      },
    ]);
  });

  it('insere só o nome quando os parênteses já estão no código', () => {
    expect(suggestFunctions(CATALOG, 'Pa', { hasParens: true })[0].insertText).toBe('Pare');
  });
});

describe('findSuggestionTarget', () => {
  it('pega a parte do nome antes do cursor, que filtra as sugestões', () => {
    expect(target('Andar();\nVi', '')).toEqual({
      before: 'Vi',
      after: '',
      hasParens: false,
    });
  });

  it('inclui o resto do nome depois do cursor, para substituí-lo por inteiro', () => {
    expect(target('Vire', 'Direita();')).toEqual({
      before: 'Vire',
      after: 'Direita',
      hasParens: true,
    });
  });

  it('reconhece os parênteses que já estão depois do nome', () => {
    expect(target('Pa', '();')?.hasParens).toBe(true);
    expect(target('Pa', ' ();')?.hasParens).toBe(true);
    expect(target('Pa', ' Andar();')?.hasParens).toBe(false);
  });

  it('não apaga o comando que já está depois do cursor', () => {
    expect(target('A', 'Pare();')).toEqual({ before: 'A', after: '', hasParens: false });
  });

  it('não sugere dentro de comentários', () => {
    expect(target('// vai para', '')).toBeNull();
    expect(target('Andar(); /* vai para', ' */')).toBeNull();
    expect(target('/* vira\ne para', '')).toBeNull();
  });

  it('volta a sugerir depois do fim do comentário', () => {
    expect(target('// anda\nPa', '')?.before).toBe('Pa');
    expect(target('/* anda */ Pa', '')?.before).toBe('Pa');
  });
});
