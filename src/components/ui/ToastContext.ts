import { createContext, useContext } from 'react';
import type { ToastType } from './Toast';

export type ToastContextValue = {
  /** Mostra um aviso no canto da tela. Um aviso novo substitui o anterior. */
  showToast: (type: ToastType, message: string) => void;
};

export const ToastContext = createContext<ToastContextValue | undefined>(undefined);

export function useToast() {
  const context = useContext(ToastContext);

  if (!context) {
    throw new Error('useToast deve ser usado dentro de um ToastProvider');
  }

  return context;
}
