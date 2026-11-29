import type { FunctionCallNode } from '../editor/parser';
import type { FunctionSummary } from '../functions/functionsApi';
import { EMPTY_WORKSPACE, type WorkspaceState } from './types';

/**
 * ID do bloco de uma chamada, pela posição dela na lista. Liga o bloco à linha
 * de origem (RF15) mesmo quando o painel deixa de fora algum bloco inválido.
 */
export const blockIdFor = (callIndex: number) => `call-${callIndex}`;

/**
 * Converte as chamadas lidas pelo parser na serialização do workspace: um
 * bloco por chamada, na ordem do código (RF13), com o tipo da `blocoDefinicao`
 * do catálogo. Chamadas de funções fora do catálogo são ignoradas.
 *
 * Os blocos ficam soltos, sem `next`, para aparecerem separados como no
 * protótipo (frame "S03 Valido"); o painel os empilha na mesma ordem.
 */
export function mapCallsToBlocks(
  calls: readonly FunctionCallNode[],
  functionsByName: ReadonlyMap<string, FunctionSummary>,
): WorkspaceState {
  const blocks = calls.flatMap((call, index) => {
    const fn = functionsByName.get(call.name);
    return fn ? [{ type: fn.blocoDefinicao.type, id: blockIdFor(index) }] : [];
  });

  return blocks.length ? { blocks: { languageVersion: 0, blocks } } : EMPTY_WORKSPACE;
}
