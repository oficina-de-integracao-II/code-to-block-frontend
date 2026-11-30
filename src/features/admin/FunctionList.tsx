import pencilIcon from '../../assets/icons/pencil.svg';
import trashIcon from '../../assets/icons/trash.svg';
import { useFunctions } from '../functions/FunctionsContext';
import type { FunctionSummary } from '../functions/functionsApi';

type FunctionListProps = {
  /** Função aberta no formulário, destacada na lista. */
  selectedId: number | null;
  /** Trava as ações enquanto uma função é salva. */
  disabled?: boolean;
  onNew: () => void;
  onEdit: (fn: FunctionSummary) => void;
  onDelete: (fn: FunctionSummary) => void;
};

const iconButtonClasses = 'cursor-pointer disabled:cursor-not-allowed disabled:opacity-50';

/** Coluna "Funções do catálogo" do protótipo (frame "S07 Admin funcoes"). */
export function FunctionList({
  selectedId,
  disabled = false,
  onNew,
  onEdit,
  onDelete,
}: FunctionListProps) {
  const { functions, loading, error, reload } = useFunctions();

  return (
    <section aria-label="Funções do catálogo" className="flex flex-col bg-surface">
      <header className="flex items-center justify-between gap-4 px-8 py-6">
        <h2 className="font-heading text-[22px] font-bold text-ink">Funções do catálogo</h2>
        {/* Desabilitado como o componente "Botão" do protótipo: cinza, sem borda e sombra. */}
        <button
          type="button"
          disabled={disabled}
          onClick={onNew}
          className="h-11 shrink-0 rounded-16 border-[3px] border-ink bg-primary px-6
            font-heading text-lg font-bold text-white shadow-[0px_4px_0px_0px_#1f2945]
            disabled:cursor-not-allowed disabled:border-transparent disabled:bg-[#d5dbe8]
            disabled:text-ink-muted disabled:shadow-none"
        >
          + Nova função
        </button>
      </header>
      <div className="h-0.5 bg-divider" />

      {/* Ao recarregar depois de uma mudança, a lista atual fica na tela. */}
      {loading && !functions.length && (
        <p role="status" className="px-8 py-4 text-ink-muted">
          Carregando funções...
        </p>
      )}

      {error && (
        <div role="alert" className="flex flex-col items-start gap-2 px-8 py-4">
          <p className="text-danger-text">{error}</p>
          <button type="button" onClick={reload} className="font-bold text-primary underline">
            Tentar de novo
          </button>
        </div>
      )}

      {!loading && !error && !functions.length && (
        <p className="px-8 py-4 text-ink-muted">
          O catálogo ainda está vazio. Use "+ Nova função" para criar a primeira.
        </p>
      )}

      <ul className="py-2">
        {functions.map((fn) => {
          const selected = fn.id === selectedId;

          return (
            <li
              key={fn.id}
              aria-current={selected || undefined}
              className={`flex items-center justify-between gap-4 px-8 py-4 text-lg text-ink
                ${selected ? 'bg-[#d9ebff] font-extrabold' : ''}`}
            >
              <span className="truncate">{fn.nome}</span>
              <div className="flex shrink-0 gap-3">
                <button
                  type="button"
                  aria-label={`Editar "${fn.nome}"`}
                  disabled={disabled}
                  onClick={() => onEdit(fn)}
                  className={iconButtonClasses}
                >
                  <img src={pencilIcon} alt="" className="size-6" />
                </button>
                <button
                  type="button"
                  aria-label={`Apagar "${fn.nome}"`}
                  disabled={disabled}
                  onClick={() => onDelete(fn)}
                  className={iconButtonClasses}
                >
                  <img src={trashIcon} alt="" className="size-6" />
                </button>
              </div>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
