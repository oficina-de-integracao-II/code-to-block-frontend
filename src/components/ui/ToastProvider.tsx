import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { Toast, type ToastType } from './Toast';
import { ToastContext } from './ToastContext';

type Feedback = { id: number; type: ToastType; message: string };

/**
 * Avisos (toasts) do app todo, um de cada vez: um aviso novo toma o lugar do
 * anterior, em vez de os dois se sobreporem no mesmo canto da tela.
 */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  // Um aviso novo, mesmo com o mesmo texto, recomeça a contagem do toast.
  const feedbackId = useRef(0);
  const dismiss = useCallback(() => setFeedback(null), []);

  const showToast = useCallback((type: ToastType, message: string) => {
    feedbackId.current += 1;
    setFeedback({ id: feedbackId.current, type, message });
  }, []);

  const value = useMemo(() => ({ showToast }), [showToast]);

  return (
    <ToastContext.Provider value={value}>
      {children}
      {feedback && (
        <Toast
          key={feedback.id}
          type={feedback.type}
          message={feedback.message}
          onDismiss={dismiss}
        />
      )}
    </ToastContext.Provider>
  );
}
