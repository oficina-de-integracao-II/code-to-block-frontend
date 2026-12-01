import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { BlocksErrorBoundary } from './BlocksErrorBoundary';

function BrokenWorkspace(): never {
  throw new Error('Falha ao baixar o Blockly');
}

describe('BlocksErrorBoundary', () => {
  it('renderiza os blocos quando não há erro', () => {
    render(
      <BlocksErrorBoundary>
        <p>Blocos</p>
      </BlocksErrorBoundary>,
    );

    expect(screen.getByText('Blocos')).toBeInTheDocument();
  });

  it('mostra um aviso com opção de recarregar quando o painel falha', () => {
    // O React registra o erro capturado no console; silencia nos testes.
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});

    render(
      <BlocksErrorBoundary>
        <BrokenWorkspace />
      </BlocksErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Não foi possível carregar os blocos.');
    expect(screen.getByRole('button', { name: 'Recarregar página' })).toBeInTheDocument();

    consoleError.mockRestore();
  });

  it('recarrega a página ao clicar em "Recarregar página"', async () => {
    const user = userEvent.setup();
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    // O jsdom não deixa espionar `location.reload`; troca o `location` inteiro
    // e o devolve mesmo se o teste falhar.
    const originalLocation = window.location;
    const reload = vi.fn();
    vi.stubGlobal('location', { ...originalLocation, reload });
    onTestFinished(() => {
      vi.stubGlobal('location', originalLocation);
      consoleError.mockRestore();
    });

    render(
      <BlocksErrorBoundary>
        <BrokenWorkspace />
      </BlocksErrorBoundary>,
    );
    await user.click(screen.getByRole('button', { name: 'Recarregar página' }));

    expect(reload).toHaveBeenCalledOnce();
  });
});
