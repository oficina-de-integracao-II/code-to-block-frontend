import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from './AuthContext';

type AdminRouteProps = {
  children: ReactNode;
};

/**
 * Só o perfil ADMIN entra; os demais voltam para a área de trabalho. É só
 * navegação: o backend também recusa (403) as alterações de quem não é ADMIN.
 */
export function AdminRoute({ children }: AdminRouteProps) {
  const { user } = useAuth();

  if (user?.role !== 'ADMIN') {
    return <Navigate to="/app" replace />;
  }

  return children;
}
