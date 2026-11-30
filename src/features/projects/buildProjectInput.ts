import { mapCallsToBlocks } from '../blocks/mapCallsToBlocks';
import { validateCode } from '../editor/parser';
import type { FunctionSummary } from '../functions/functionsApi';
import type { ProjectInput } from './projectsApi';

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
