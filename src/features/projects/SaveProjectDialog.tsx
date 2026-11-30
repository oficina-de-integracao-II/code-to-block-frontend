import { useCallback, useId, useState, type FormEvent } from 'react';
import closeIcon from '../../assets/icons/x.svg';
import beepMascot from '../../assets/mascot/beep.svg';
import { Button } from '../../components/ui/Button';
import { TextField } from '../../components/ui/TextField';
import { useModalDialog } from '../../hooks/useModalDialog';
import { PROJECT_NAME_MAX_LENGTH } from './projectsApi';

type SaveProjectDialogProps = {
  isSaving: boolean;
  onSave: (nome: string) => void;
  onClose: () => void;
};

/** Pede o nome no primeiro salvamento, como no protótipo (frame "S05 Padrao"). */
export function SaveProjectDialog({ isSaving, onSave, onClose }: SaveProjectDialogProps) {
  const [nome, setNome] = useState('');
  const [error, setError] = useState<string | null>(null);
  // Fechar durante o salvamento não cancela o `POST`: o projeto seria criado
  // mesmo assim, com o diálogo já fechado.
  const close = useCallback(() => {
    if (!isSaving) onClose();
  }, [isSaving, onClose]);
  const { dialogRef, titleRef } = useModalDialog(close);
  const titleId = useId();

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    if (!nome.trim()) {
      // Frame "S05 Erro nome vazio".
      setError('Escreva um nome para guardar o projeto.');
      return;
    }

    onSave(nome);
  }

  return (
    <>
      <div
        aria-hidden="true"
        onClick={close}
        className="fixed inset-0 z-40 bg-[rgba(13,20,38,0.55)]"
      />

      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="fixed top-1/2 left-1/2 z-50 w-[min(480px,calc(100%-32px))] -translate-x-1/2
                   -translate-y-1/2 rounded-[24px] border-[3px] border-[#1c2645] bg-surface p-8
                   shadow-[0px_6px_0px_0px_#1c2645]"
      >
        <form noValidate onSubmit={handleSubmit} className="flex flex-col gap-5">
          <header className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {/* O desenho do Beep passa um pouco das bordas da área de 56px. */}
              <div className="relative size-14 shrink-0">
                <img
                  src={beepMascot}
                  alt=""
                  className="absolute inset-y-0 -left-[4.17px] h-14 w-[64.05px] max-w-none"
                />
              </div>
              <h2
                ref={titleRef}
                id={titleId}
                tabIndex={-1}
                className="font-heading text-2xl font-bold text-ink outline-none"
              >
                Guardar projeto
              </h2>
            </div>
            <button
              type="button"
              aria-label="Fechar"
              disabled={isSaving}
              onClick={close}
              className="cursor-pointer disabled:cursor-not-allowed disabled:opacity-50"
            >
              <img src={closeIcon} alt="" className="size-6" />
            </button>
          </header>

          <p className="text-lg text-ink-muted">Que nome vamos dar?</p>

          <TextField
            label="Nome do projeto"
            value={nome}
            maxLength={PROJECT_NAME_MAX_LENGTH}
            error={error ?? undefined}
            onChange={(event) => {
              setNome(event.target.value);
              setError(null);
            }}
          />

          <p className="text-sm text-ink-muted">
            Sugestões: &quot;Meu robô&quot;, &quot;Teste de giro&quot;, &quot;Quadrado&quot;
          </p>

          {/* Os botões têm a largura do texto, como no protótipo. */}
          <div className="flex justify-end gap-3">
            <div>
              <Button type="button" styleVariant="secundario" disabled={isSaving} onClick={close}>
                Cancelar
              </Button>
            </div>
            <div>
              <Button type="submit" disabled={isSaving}>
                {isSaving ? 'Guardando…' : 'Guardar'}
              </Button>
            </div>
          </div>
        </form>
      </section>
    </>
  );
}
