import { useCallback, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { ToolbarButton } from '../../components/ui/ToolbarButton';
import { useAuth } from '../auth/AuthContext';
import { useProject } from '../projects/ProjectContext';

/**
 * Entrada da administração na barra da área de trabalho, só para o perfil
 * ADMIN. Sair da área de trabalho perde o código, então pede para descartar
 * as alterações não salvas, como ao abrir outro projeto.
 */
export function AdminLink() {
  const { user } = useAuth();
  const { hasUnsavedChanges } = useProject();
  const navigate = useNavigate();
  const [isConfirming, setIsConfirming] = useState(false);
  const cancel = useCallback(() => setIsConfirming(false), []);

  if (user?.role !== 'ADMIN') return null;

  const goToAdmin = () => navigate('/admin');

  return (
    <>
      <ToolbarButton onClick={() => (hasUnsavedChanges ? setIsConfirming(true) : goToAdmin())}>
        Administração
      </ToolbarButton>

      {isConfirming && (
        <ConfirmDialog
          title="Descartar alterações?"
          message="Você mudou coisas e ainda não guardou."
          cancelLabel="Cancelar"
          confirmLabel="Descartar"
          onCancel={cancel}
          onConfirm={goToAdmin}
        />
      )}
    </>
  );
}
