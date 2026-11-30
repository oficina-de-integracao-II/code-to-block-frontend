import axios from 'axios';
import { useCallback, useRef, useState } from 'react';
import { Toast, type ToastType } from '../../components/ui/Toast';
import { SaveProjectError, useProject } from './ProjectContext';
import { SaveProjectDialog } from './SaveProjectDialog';

type Feedback = { id: number; type: ToastType; message: string };

function saveErrorMessage(error: unknown) {
  if (error instanceof SaveProjectError) return error.message;

  // Sem resposta do servidor: texto do toast de erro do protótipo.
  if (axios.isAxiosError(error) && !error.response) {
    return 'Perdi a conexão. Vamos tentar de novo?';
  }

  return 'Não deu para guardar o projeto. Tente de novo.';
}

/**
 * Botão "Guardar" da barra superior. Na primeira vez pede o nome; depois
 * atualiza o mesmo projeto direto, sem perguntar de novo.
 */
export function SaveProjectButton() {
  const { project, saveProject } = useProject();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  // Um aviso novo, mesmo com o mesmo texto, recomeça a contagem do toast.
  const feedbackId = useRef(0);
  const dismissFeedback = useCallback(() => setFeedback(null), []);
  const closeDialog = useCallback(() => setIsDialogOpen(false), []);

  function showFeedback(type: ToastType, message: string) {
    feedbackId.current += 1;
    setFeedback({ id: feedbackId.current, type, message });
  }

  async function save(nome: string) {
    setIsSaving(true);

    try {
      await saveProject(nome);
      setIsDialogOpen(false);
      showFeedback('sucesso', 'Pronto! Projeto guardado.');
    } catch (error) {
      // O diálogo continua aberto, com o nome digitado, para tentar de novo.
      showFeedback('erro', saveErrorMessage(error));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <button
        type="button"
        disabled={isSaving}
        onClick={() => (project ? save(project.nome) : setIsDialogOpen(true))}
        className="h-10 rounded-16 border-[3px] border-ink bg-surface px-6 font-heading text-lg
          font-bold text-ink shadow-[0px_4px_0px_0px_#1f2945]
          disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isSaving && !isDialogOpen ? 'Guardando…' : 'Guardar'}
      </button>

      {isDialogOpen && (
        <SaveProjectDialog isSaving={isSaving} onSave={save} onClose={closeDialog} />
      )}

      {feedback && (
        <Toast
          key={feedback.id}
          type={feedback.type}
          message={feedback.message}
          onDismiss={dismissFeedback}
        />
      )}
    </>
  );
}
