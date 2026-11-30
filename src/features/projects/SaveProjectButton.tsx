import { useCallback, useState } from 'react';
import { useToast } from '../../components/ui/ToastContext';
import { ToolbarButton } from '../../components/ui/ToolbarButton';
import { apiErrorMessage } from '../../services/apiErrors';
import { useProject } from './ProjectContext';
import { SaveProjectDialog } from './SaveProjectDialog';

/**
 * Botão "Guardar" da barra superior. Na primeira vez pede o nome; depois
 * atualiza o mesmo projeto direto, sem perguntar de novo.
 */
export function SaveProjectButton() {
  const { project, saveProject } = useProject();
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const { showToast } = useToast();
  const closeDialog = useCallback(() => setIsDialogOpen(false), []);

  async function save(nome: string) {
    setIsSaving(true);

    try {
      await saveProject(nome);
      setIsDialogOpen(false);
      showToast('sucesso', 'Pronto! Projeto guardado.');
    } catch (error) {
      // O diálogo continua aberto, com o nome digitado, para tentar de novo.
      showToast('erro', apiErrorMessage(error, 'Não deu para guardar o projeto. Tente de novo.'));
    } finally {
      setIsSaving(false);
    }
  }

  return (
    <>
      <ToolbarButton
        disabled={isSaving}
        onClick={() => (project ? save(project.nome) : setIsDialogOpen(true))}
      >
        {isSaving && !isDialogOpen ? 'Guardando…' : 'Guardar'}
      </ToolbarButton>

      {isDialogOpen && (
        <SaveProjectDialog isSaving={isSaving} onSave={save} onClose={closeDialog} />
      )}
    </>
  );
}
