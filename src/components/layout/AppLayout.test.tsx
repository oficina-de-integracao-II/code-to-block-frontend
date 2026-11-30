import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ToastProvider } from '../ui/ToastProvider';
import { describe, expect, it } from 'vitest';
import { AuthProvider } from '../../features/auth/AuthProvider';
import { EditorProvider } from '../../features/editor/EditorProvider';
import { FunctionsProvider } from '../../features/functions/FunctionsProvider';
import { ProjectProvider } from '../../features/projects/ProjectProvider';
import { AppLayout } from './AppLayout';

describe('AppLayout', () => {
  it('renderiza as áreas de funções, editor e blocos', async () => {
    render(
      <MemoryRouter>
        <AuthProvider>
          <ToastProvider>
            <FunctionsProvider>
              <EditorProvider>
                <ProjectProvider>
                  <AppLayout />
                </ProjectProvider>
              </EditorProvider>
            </FunctionsProvider>
          </ToastProvider>
        </AuthProvider>
      </MemoryRouter>,
    );

    expect(screen.getByRole('region', {
      name: 'Painel de funções',
    })).toBeInTheDocument();

    const editorRegion = screen.getByRole('region', { name: 'Editor' });
    expect(await within(editorRegion).findByLabelText('Editor de código')).toBeInTheDocument();

    const blocksRegion = screen.getByRole('region', { name: 'Painel de blocos' });
    expect(await within(blocksRegion).findByTestId('blocks-workspace')).toBeInTheDocument();
  });
});