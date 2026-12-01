import { Component, type ReactNode } from 'react';

type BlocksErrorBoundaryProps = { children: ReactNode };
type BlocksErrorBoundaryState = { failed: boolean };

/**
 * Se o painel de blocos não carregar (ex.: queda de conexão ao baixar o
 * Blockly), mostra um aviso no lugar dele em vez de derrubar a tela inteira.
 */
export class BlocksErrorBoundary extends Component<
  BlocksErrorBoundaryProps,
  BlocksErrorBoundaryState
> {
  state: BlocksErrorBoundaryState = { failed: false };

  static getDerivedStateFromError(): BlocksErrorBoundaryState {
    return { failed: true };
  }

  render() {
    if (!this.state.failed) return this.props.children;

    return (
      <div role="alert" className="flex flex-col items-start gap-2">
        <p className="text-sm text-danger-text">Não foi possível carregar os blocos.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-[10px] bg-soft-danger px-3 py-2 text-sm
                     font-extrabold text-danger-text"
        >
          Recarregar página
        </button>
      </div>
    );
  }
}
