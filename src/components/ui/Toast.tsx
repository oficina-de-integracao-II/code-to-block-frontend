import { useEffect } from 'react';
import errorIcon from '../../assets/icons/toast-error.svg';
import successIcon from '../../assets/icons/toast-success.svg';

export type ToastType = 'sucesso' | 'erro';

/** Tempo na tela: o componente "Toast" do protótipo pede pelo menos 6 s. */
export const TOAST_DURATION_MS = 6000;

const variants: Record<ToastType, { icon: string; symbol: string; classes: string }> = {
  sucesso: { icon: successIcon, symbol: '✓', classes: 'border-ok-text bg-surface text-ok-text' },
  erro: {
    icon: errorIcon,
    symbol: '!',
    classes: 'border-danger-text bg-soft-danger text-danger-text',
  },
};

type ToastProps = {
  type: ToastType;
  message: string;
  /** Chamado ao fim de `TOAST_DURATION_MS`. Deve ser estável (`useCallback`). */
  onDismiss: () => void;
};

/** Aviso no canto da tela, como o componente "Toast" do protótipo. */
export function Toast({ type, message, onDismiss }: ToastProps) {
  useEffect(() => {
    const timer = setTimeout(onDismiss, TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [onDismiss]);

  const { icon, symbol, classes } = variants[type];

  return (
    <div
      // Lido pelo leitor de tela ao aparecer; o erro interrompe, o sucesso não.
      role={type === 'erro' ? 'alert' : 'status'}
      className={`fixed right-6 bottom-6 z-[60] flex items-center gap-3 rounded-16
        border-[3px] py-4 pr-5 pl-4 text-base shadow-[0px_4px_0px_0px_#1f2945] ${classes}`}
    >
      <span
        aria-hidden="true"
        className="relative flex size-7 shrink-0 items-center justify-center text-white"
      >
        <img src={icon} alt="" className="absolute inset-0 size-7" />
        <span className="relative">{symbol}</span>
      </span>
      {message}
    </div>
  );
}
