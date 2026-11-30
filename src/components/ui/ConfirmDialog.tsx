import { useCallback, useId } from 'react';
import sadBeep from '../../assets/mascot/beep-sad.svg';
import { useModalDialog } from '../../hooks/useModalDialog';
import { Button } from './Button';

type ConfirmDialogProps = {
  title: string;
  message: string;
  cancelLabel: string;
  confirmLabel: string;
  onCancel: () => void;
  onConfirm: () => void;
  /**
   * Enquanto a confirmação é processada, não deixa confirmar de novo nem fechar:
   * fechar não desfaz o que já foi pedido ao servidor.
   */
  isBusy?: boolean;
  /** Texto do botão de confirmar enquanto processa, como "Apagando…". */
  busyLabel?: string;
};

/**
 * Confirmação de uma ação que não dá para desfazer, como nos frames
 * "S08 Apagar projeto" e "S08 Descartar alteracoes" do protótipo.
 */
export function ConfirmDialog({
  title,
  message,
  cancelLabel,
  confirmLabel,
  onCancel,
  onConfirm,
  isBusy = false,
  busyLabel = confirmLabel,
}: ConfirmDialogProps) {
  const cancel = useCallback(() => {
    if (!isBusy) onCancel();
  }, [isBusy, onCancel]);
  const { dialogRef, titleRef } = useModalDialog(cancel);
  const titleId = useId();

  return (
    <>
      <div
        aria-hidden="true"
        onClick={cancel}
        className="fixed inset-0 z-40 bg-[rgba(13,20,38,0.55)]"
      />

      <section
        ref={dialogRef}
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="fixed top-1/2 left-1/2 z-50 flex w-[min(440px,calc(100%-32px))]
                   -translate-x-1/2 -translate-y-1/2 flex-col items-center gap-6 rounded-[24px]
                   border-[3px] border-[#1c2645] bg-surface p-8 text-center
                   shadow-[0px_6px_0px_0px_#1c2645]"
      >
        <img src={sadBeep} alt="" className="size-[72px]" />
        <h2
          ref={titleRef}
          id={titleId}
          tabIndex={-1}
          className="font-heading text-[22px] font-bold break-words text-ink outline-none"
        >
          {title}
        </h2>
        <p className="text-base text-ink-muted">{message}</p>

        <div className="flex w-full gap-3">
          <div className="min-w-0 flex-1">
            <Button type="button" styleVariant="secundario" disabled={isBusy} onClick={cancel}>
              {cancelLabel}
            </Button>
          </div>
          <div className="min-w-0 flex-1">
            <Button type="button" styleVariant="destrutivo" onClick={onConfirm} disabled={isBusy}>
              {isBusy ? busyLabel : confirmLabel}
            </Button>
          </div>
        </div>
      </section>
    </>
  );
}
