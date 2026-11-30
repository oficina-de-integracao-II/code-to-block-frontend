import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, describe, expect, it } from 'vitest';
import { TOKEN_KEY } from '../services/api';
import { AppRouter } from './router';

describe('AppRouter', () => {
  afterEach(() => localStorage.clear());

  it('mostra a área de trabalho em /app quando há sessão ativa', () => {
    localStorage.setItem(TOKEN_KEY, 'token-valido');
    window.history.pushState({}, '', '/app');

    render(<AppRouter />);

    expect(screen.getByRole('region', { name: 'Editor' })).toBeInTheDocument();
  });

  it('o aviso da área de trabalho não continua na tela de login depois de sair', async () => {
    localStorage.setItem(TOKEN_KEY, 'token-valido');
    window.history.pushState({}, '', '/app');
    const user = userEvent.setup();
    render(<AppRouter />);

    // Guarda um projeto (o catálogo precisa ter carregado) e o aviso aparece.
    await screen.findAllByRole('button', { name: /^Inserir / });
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.type(screen.getByLabelText('Nome do projeto'), 'Meu robô');
    await user.keyboard('{Enter}');
    expect(await screen.findByText('Pronto! Projeto guardado.')).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Sair' }));

    expect(await screen.findByRole('heading', { name: 'Entrar' })).toBeInTheDocument();
    expect(screen.queryByText('Pronto! Projeto guardado.')).not.toBeInTheDocument();
  });
});
