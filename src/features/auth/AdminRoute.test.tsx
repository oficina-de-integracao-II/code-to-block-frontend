import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AdminRoute } from './AdminRoute';
import { AuthContext } from './AuthContext';
import type { AuthUser } from './authApi';

function renderAs(user: AuthUser | null) {
  return render(
    <MemoryRouter initialEntries={['/admin']}>
      <AuthContext.Provider value={{ user, token: 't', login: () => {}, logout: () => {} }}>
        <Routes>
          <Route path="/app" element={<h1>Área de trabalho</h1>} />
          <Route
            path="/admin"
            element={
              <AdminRoute>
                <h1>Administração</h1>
              </AdminRoute>
            }
          />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  );
}

const user = (role: AuthUser['role']): AuthUser => ({ id: 1, nome: 'Ana', email: 'a@a.com', role });

describe('AdminRoute', () => {
  it('mostra a área administrativa ao perfil ADMIN', () => {
    renderAs(user('ADMIN'));

    expect(screen.getByRole('heading', { name: 'Administração' })).toBeInTheDocument();
  });

  it('manda o usuário comum de volta para a área de trabalho', () => {
    renderAs(user('USER'));

    expect(screen.getByRole('heading', { name: 'Área de trabalho' })).toBeInTheDocument();
    expect(screen.queryByRole('heading', { name: 'Administração' })).not.toBeInTheDocument();
  });

  it('manda de volta também quando o perfil não é conhecido', () => {
    renderAs(null);

    expect(screen.getByRole('heading', { name: 'Área de trabalho' })).toBeInTheDocument();
  });
});
