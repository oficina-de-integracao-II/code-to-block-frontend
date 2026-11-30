import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { useAuth } from './AuthContext';
import { logoutUser } from './authApi';

type LogoutButtonProps = {
  /** Pede para descartar as alterações não salvas antes de sair. */
  hasUnsavedChanges?: boolean;
};

export function LogoutButton({ hasUnsavedChanges = false }: LogoutButtonProps) {
  const { logout } = useAuth();
  const navigate = useNavigate();
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const [isConfirming, setIsConfirming] = useState(false);

  async function handleLogout() {
    setIsLoggingOut(true);

    try {
      await logoutUser();
    } catch {
      // A sessão local é limpa mesmo se a chamada ao backend falhar.
    } finally {
      logout();
      navigate('/login');
    }
  }

  return (
    <>
      <button
        type="button"
        // Sair é uma navegação interna: o aviso do navegador (`beforeunload`) não aparece.
        onClick={() => (hasUnsavedChanges ? setIsConfirming(true) : handleLogout())}
        disabled={isLoggingOut}
        className="rounded-16 border-[3px] border-ink bg-surface px-6 py-2
          font-heading text-sm font-bold text-ink
          disabled:cursor-not-allowed disabled:opacity-60"
      >
        {isLoggingOut ? 'Saindo…' : 'Sair'}
      </button>

      {isConfirming && (
        <ConfirmDialog
          title="Descartar alterações?"
          message="Você mudou coisas e ainda não guardou."
          cancelLabel="Cancelar"
          confirmLabel="Descartar"
          onCancel={() => setIsConfirming(false)}
          onConfirm={() => {
            setIsConfirming(false);
            handleLogout();
          }}
        />
      )}
    </>
  );
}
