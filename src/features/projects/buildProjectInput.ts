import { mapCallsToBlocks } from '../blocks/mapCallsToBlocks';
import { validateCode } from '../editor/parser';
import type { FunctionSummary } from '../functions/functionsApi';
import {
  PROJECT_BLOCKS_MAX_LENGTH,
  PROJECT_CODE_MAX_LENGTH,
  type ProjectInput,
} from './projectsApi';

/**
 * Monta o que é guardado (RF17): o código do editor e o estado dos blocos que
 * ele gera, com as mesmas regras do painel (só chamadas válidas viram blocos).
 */
export function buildProjectInput(
  nome: string,
  code: string,
  functionsByName: ReadonlyMap<string, FunctionSummary>,
): ProjectInput {
  const { calls } = validateCode(code, [...functionsByName.keys()]);

  return {
    nome: nome.trim(),
    codigoFonte: code,
    estadoBlocos: mapCallsToBlocks(calls, functionsByName),
  };
}

/**
 * Por que o projeto passa dos limites do backend, ou `null` se ele cabe. O
 * backend recusaria com 400, e tentar de novo não resolve.
 */
export function projectSizeError({ codigoFonte, estadoBlocos }: ProjectInput) {
  if (codigoFonte.length > PROJECT_CODE_MAX_LENGTH) {
    const limit = PROJECT_CODE_MAX_LENGTH.toLocaleString('pt-BR');
    return `O código passou de ${limit} caracteres. Divida em projetos menores para guardar.`;
  }

  if (JSON.stringify(estadoBlocos).length > PROJECT_BLOCKS_MAX_LENGTH) {
    return 'São blocos demais para um projeto só. Divida em projetos menores para guardar.';
  }

  return null;
}
