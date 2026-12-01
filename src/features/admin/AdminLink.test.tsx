import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { AuthContext } from '../auth/AuthContext';
import type { AuthUser } from '../auth/authApi';
import { ProjectContext, type ProjectContextValue } from '../projects/ProjectContext';
import { AdminLink } from './AdminLink';

function renderAs(role: AuthUser['role'], hasUnsavedChanges = false) {
  const user: AuthUser = { id: 1, nome: 'Ana', email: 'ana@email.com', role };
  const project: ProjectContextValue = {
    project: null,
    hasUnsavedChanges,
    saveProject: async () => {},
    openProject: () => {},
    forgetProject: () => {},
  };

  render(
    <MemoryRouter initialEntries={['/app']}>
      <AuthContext.Provider value={{ user, token: 't', login: () => {}, logout: () => {} }}>
        <ProjectContext.Provider value={project}>
          <Routes>
            <Route path="/app" element={<AdminLink />} />
            <Route path="/admin" element={<h1>Administração de funções</h1>} />
          </Routes>
        </ProjectContext.Provider>
      </AuthContext.Provider>
    </MemoryRouter>,
  );

  return userEvent.setup();
}

describe('AdminLink', () => {
  it('o usuário comum não vê a área administrativa', () => {
    renderAs('USER');

    expect(screen.queryByRole('button', { name: 'Administração' })).not.toBeInTheDocument();
  });

  it('o administrador entra na área administrativa', async () => {
    const user = renderAs('ADMIN');

    await user.click(screen.getByRole('button', { name: 'Administração' }));

    const heading = screen.getByRole('heading', { name: 'Administração de funções' });
    expect(heading).toBeInTheDocument();
  });

  it('pede para descartar as alterações não salvas antes de sair', async () => {
    const user = renderAs('ADMIN', true);

    await user.click(screen.getByRole('button', { name: 'Administração' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByRole('button', { name: 'Administração' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Administração' }));
    await user.click(screen.getByRole('button', { name: 'Descartar' }));
    const heading = screen.getByRole('heading', { name: 'Administração de funções' });
    expect(heading).toBeInTheDocument();
  });
});
