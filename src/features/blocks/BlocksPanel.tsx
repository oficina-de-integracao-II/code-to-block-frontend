import { lazy, Suspense } from 'react';
import lockIcon from '../../assets/icons/lock.svg';
import { BlocksErrorBoundary } from './BlocksErrorBoundary';
import { EMPTY_WORKSPACE, type WorkspaceState } from './types';

// O Blockly é pesado: carregado só quando o painel aparece.
const BlocksWorkspace = lazy(() =>
  import('./BlocksWorkspace').then((module) => ({ default: module.BlocksWorkspace })),
);

type BlocksPanelProps = {
  state?: WorkspaceState;
};

export function BlocksPanel({ state = EMPTY_WORKSPACE }: BlocksPanelProps) {
  const isEmpty = !state.blocks?.blocks.length;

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
            <BlocksWorkspace state={state} />
          </Suspense>
        </BlocksErrorBoundary>
      </div>
    </section>
  );
}
