import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TOAST_DURATION_MS } from './Toast';
import { useToast } from './ToastContext';
import { ToastProvider } from './ToastProvider';

/** Botões que disparam avisos, como as telas do app. */
function Actions() {
  const { showToast } = useToast();

  return (
    <>
      <button type="button" onClick={() => showToast('sucesso', 'Pronto! Projeto guardado.')}>
        Guardar
      </button>
      <button type="button" onClick={() => showToast('erro', 'Perdi a conexão.')}>
        Falhar
      </button>
    </>
  );
}

function renderActions() {
  render(
    <ToastProvider>
      <Actions />
    </ToastProvider>,
  );

  // Com relógio falso, o userEvent precisa avançar o mesmo relógio.
  return vi.isFakeTimers()
    ? userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    : userEvent.setup();
}

describe('ToastProvider', () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it('mostra o aviso pedido por qualquer tela', async () => {
    const user = renderActions();

    await user.click(screen.getByRole('button', { name: 'Falhar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Perdi a conexão.');
  });

  it('um aviso novo toma o lugar do anterior, sem sobrepor', async () => {
    const user = renderActions();

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.click(screen.getByRole('button', { name: 'Falhar' }));

    expect(screen.getByRole('alert')).toHaveTextContent('Perdi a conexão.');
    expect(screen.queryByText('Pronto! Projeto guardado.')).not.toBeInTheDocument();
  });

  it('repetir o mesmo aviso recomeça a contagem', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    const user = renderActions();

    await user.click(screen.getByRole('button', { name: 'Falhar' }));
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1000));
    await user.click(screen.getByRole('button', { name: 'Falhar' }));
    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1000));
    expect(screen.getByRole('alert')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(1000));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('lança erro ao usar useToast fora de um ToastProvider', () => {
    expect(() => render(<Actions />)).toThrow(
      'useToast deve ser usado dentro de um ToastProvider',
    );
  });
});
