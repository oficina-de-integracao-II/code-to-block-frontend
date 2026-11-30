import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toast, TOAST_DURATION_MS } from './Toast';

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('anuncia o sucesso sem interromper o leitor de tela', () => {
    render(<Toast type="sucesso" message="Pronto! Projeto guardado." onDismiss={() => {}} />);

    expect(screen.getByRole('status')).toHaveTextContent('Pronto! Projeto guardado.');
  });

  it('anuncia o erro com prioridade', () => {
    render(<Toast type="erro" message="Perdi a conexão." onDismiss={() => {}} />);

    expect(screen.getByRole('alert')).toHaveTextContent('Perdi a conexão.');
  });

  it('fica na tela pelo tempo do protótipo e depois avisa que pode sumir', () => {
    const onDismiss = vi.fn();
    render(<Toast type="sucesso" message="Pronto!" onDismiss={onDismiss} />);

    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS - 1));
    expect(onDismiss).not.toHaveBeenCalled();

    act(() => vi.advanceTimersByTime(1));
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});
