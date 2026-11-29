import { lazy, Suspense, useMemo } from 'react';
import lockIcon from '../../assets/icons/lock.svg';
import type { FunctionCallNode } from '../editor/parser';
import { useFunctions } from '../functions/FunctionsContext';
import { BlocksErrorBoundary } from './BlocksErrorBoundary';
import { mapCallsToBlocks } from './mapCallsToBlocks';
import type { WorkspaceState } from './types';

// O Blockly é pesado: carregado só quando o painel aparece.
const BlocksWorkspace = lazy(() =>
  import('./BlocksWorkspace').then((module) => ({ default: module.BlocksWorkspace })),
);

const NO_CALLS: readonly FunctionCallNode[] = [];

type BlocksPanelProps = {
  /** Chamadas válidas do código, na ordem do editor. */
  calls?: readonly FunctionCallNode[];
};

export function BlocksPanel({ calls = NO_CALLS }: BlocksPanelProps) {
  const { functions, functionsByName } = useFunctions();
  // Comparado como texto: se os blocos não mudaram (ex.: só um comentário foi
  // digitado), o estado continua o mesmo objeto e o workspace não é recarregado.
  const serialized = useMemo(
    () => JSON.stringify(mapCallsToBlocks(calls, functionsByName)),
    [calls, functionsByName],
  );
  const state = useMemo(() => JSON.parse(serialized) as WorkspaceState, [serialized]);
  const definitions = useMemo(() => functions.map((fn) => fn.blocoDefinicao), [functions]);
  const isEmpty = !state.blocks;

  return (
    <section aria-label="Painel de blocos" className="flex h-full flex-col gap-3 bg-surface p-5">
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-extrabold uppercase text-ink-muted">Blocos</h2>
        <img src={lockIcon} alt="" className="size-[14px]" />
        <p className="text-xs text-ink-muted">Aqui você só olha os blocos</p>
      </div>

      {isEmpty && (
        <p className="text-base text-ink-muted">Escreva um comando e o bloco aparece aqui!</p>
      )}

      {/* O workspace ocupa o resto da altura e rola por dentro. */}
      <div className="min-h-0 flex-1">
        <BlocksErrorBoundary>
          <Suspense fallback={<p className="text-sm text-ink-muted">Carregando blocos...</p>}>
            <BlocksWorkspace state={state} definitions={definitions} />
          </Suspense>
        </BlocksErrorBoundary>
      </div>
    </section>
  );
}
