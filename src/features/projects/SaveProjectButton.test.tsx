import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { TOAST_DURATION_MS } from '../../components/ui/Toast';
import { ToastProvider } from '../../components/ui/ToastProvider';
import { server } from '../../test/server';
import { CodeEditor } from '../editor/CodeEditor';
import { EditorProvider } from '../editor/EditorProvider';
import { FunctionsContext, type FunctionsContextValue } from '../functions/FunctionsContext';
import type { FunctionSummary } from '../functions/functionsApi';
import { useProject } from './ProjectContext';
import type { Project } from './projectsApi';
import { ProjectName } from './ProjectName';
import { ProjectProvider } from './ProjectProvider';
import { SaveProjectButton } from './SaveProjectButton';
import { UnsavedChangesNotice } from './UnsavedChangesNotice';

const API = 'http://localhost:3000';

const functions: FunctionSummary[] = [
  {
    id: 1,
    nome: 'Andar',
    descricao: 'Move o robô para frente.',
    codigoArduino: '',
    blocoDefinicao: { type: 'andar', message0: 'Andar();' },
  },
];

const catalog: FunctionsContextValue = {
  functions,
  functionsByName: new Map(functions.map((fn) => [fn.nome, fn])),
  loading: false,
  error: null,
  reload: () => {},
};

const UNSAVED = 'Você mudou coisas e ainda não guardou.';

const otherProject: Project = {
  id: 9,
  nome: 'Outro robô',
  codigoFonte: 'Pare();',
  estadoBlocos: {},
  criadoEm: '2026-11-30T10:00:00.000Z',
  atualizadoEm: '2026-11-30T10:00:00.000Z',
};

/** Abre outro projeto, como pela lista de "Projetos". */
function OpenOtherProject() {
  const { openProject } = useProject();

  return (
    <button type="button" onClick={() => openProject(otherProject)}>
      Abrir outro
    </button>
  );
}

/** Barra superior e editor, como na área de trabalho. */
function renderWorkspace(functionsContext = catalog) {
  render(
    <ToastProvider>
      <FunctionsContext.Provider value={functionsContext}>
        <EditorProvider>
          <ProjectProvider>
            <ProjectName />
            <SaveProjectButton />
            <UnsavedChangesNotice />
            <OpenOtherProject />
            <CodeEditor />
          </ProjectProvider>
        </EditorProvider>
      </FunctionsContext.Provider>
    </ToastProvider>,
  );

  // Com relógio falso, o userEvent precisa avançar o mesmo relógio.
  const user = vi.isFakeTimers()
    ? userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    : userEvent.setup();

  return { user, editor: screen.getByLabelText('Editor de código') };
}

/** Requisições de projetos que chegaram ao MSW, na ordem. */
function trackProjectRequests() {
  const requests: { method: string; path: string; body: unknown }[] = [];
  const listener = async ({ request }: { request: Request }) => {
    const path = new URL(request.url).pathname;
    if (!path.startsWith('/projects')) return;
    requests.push({ method: request.method, path, body: await request.clone().json() });
  };

  server.events.on('request:start', listener);
  onTestFinished(() => server.events.removeListener('request:start', listener));
  return requests;
}

describe('SaveProjectButton', () => {
  it('o primeiro salvamento pede o nome e cria o projeto (POST)', async () => {
    const requests = trackProjectRequests();
    const { user, editor } = renderWorkspace();

    await user.type(editor, 'Andar();');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    const dialog = screen.getByRole('dialog', { name: 'Guardar projeto' });
    await user.type(screen.getByLabelText('Nome do projeto'), 'Meu robô');
    await user.click(within(dialog).getByRole('button', { name: 'Guardar' }));

    expect(await screen.findByText('Pronto! Projeto guardado.')).toBeInTheDocument();
    expect(dialog).not.toBeInTheDocument();
    // O nome inteiro fica no `title`: na barra, nomes longos terminam em reticências.
    expect(screen.getByText('Meu robô')).toHaveAttribute('title', 'Meu robô');
    expect(requests).toEqual([
      {
        method: 'POST',
        path: '/projects',
        body: {
          nome: 'Meu robô',
          codigoFonte: 'Andar();',
          estadoBlocos: {
            blocks: { languageVersion: 0, blocks: [{ type: 'andar', id: 'call-0' }] },
          },
        },
      },
    ]);
  });

  it('salvar de novo atualiza o mesmo projeto (PUT), sem pedir o nome', async () => {
    const requests = trackProjectRequests();
    const { user, editor } = renderWorkspace();
    await user.type(editor, 'Andar();');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.type(screen.getByLabelText('Nome do projeto'), 'Meu robô');
    await user.keyboard('{Enter}');
    await screen.findByText('Pronto! Projeto guardado.');

    await user.type(editor, 'Andar();');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    await waitFor(() => expect(requests).toHaveLength(2));
    expect(requests[1]).toMatchObject({
      method: 'PUT',
      path: '/projects/1',
      body: { nome: 'Meu robô', codigoFonte: 'Andar();Andar();' },
    });
  });

  it('avisa das alterações não salvas ao mudar o código e para ao guardar', async () => {
    const { user, editor } = renderWorkspace();

    expect(screen.queryByText(UNSAVED)).not.toBeInTheDocument();

    await user.type(editor, 'Andar();');
    expect(screen.getByText(UNSAVED)).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.type(screen.getByLabelText('Nome do projeto'), 'Meu robô');
    await user.keyboard('{Enter}');
    await screen.findByText('Pronto! Projeto guardado.');
    expect(screen.queryByText(UNSAVED)).not.toBeInTheDocument();

    await user.type(editor, 'Andar();');
    expect(screen.getByText(UNSAVED)).toBeInTheDocument();
  });

  it('pede um nome antes de guardar', async () => {
    const requests = trackProjectRequests();
    const { user } = renderWorkspace();

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.type(screen.getByLabelText('Nome do projeto'), '   ');
    await user.keyboard('{Enter}');

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Escreva um nome para guardar o projeto.',
    );
    expect(screen.getByLabelText('Nome do projeto')).toHaveAttribute('aria-invalid', 'true');
    expect(requests).toEqual([]);
  });

  it('mostra o erro e mantém o diálogo aberto quando o servidor recusa', async () => {
    server.use(http.post(`${API}/projects`, () => new HttpResponse(null, { status: 500 })));
    const { user, editor } = renderWorkspace();

    await user.type(editor, 'Andar();');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.type(screen.getByLabelText('Nome do projeto'), 'Meu robô');
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não deu para guardar o projeto. Tente de novo.',
    );
    expect(screen.getByRole('dialog', { name: 'Guardar projeto' })).toBeInTheDocument();
    expect(screen.getByLabelText('Nome do projeto')).toHaveValue('Meu robô');
    expect(screen.getByText(UNSAVED)).toBeInTheDocument();
  });

  it('avisa quando a conexão cai', async () => {
    server.use(http.post(`${API}/projects`, () => HttpResponse.error()));
    const { user } = renderWorkspace();

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.type(screen.getByLabelText('Nome do projeto'), 'Meu robô');
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Perdi a conexão. Vamos tentar de novo?',
    );
  });

  it('o aviso de sucesso some depois do tempo do protótipo', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    const { user } = renderWorkspace();

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.type(screen.getByLabelText('Nome do projeto'), 'Meu robô');
    await user.keyboard('{Enter}');
    expect(await screen.findByText('Pronto! Projeto guardado.')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS));

    expect(screen.queryByText('Pronto! Projeto guardado.')).not.toBeInTheDocument();
  });

  it('lança erro ao usar useProject fora de um ProjectProvider', () => {
    function Lonely() {
      useProject();
      return null;
    }

    expect(() => render(<Lonely />)).toThrow(
      'useProject deve ser usado dentro de um ProjectProvider',
    );
  });

  it('não guarda enquanto o catálogo não carrega, para não perder os blocos', async () => {
    const requests = trackProjectRequests();
    const { user, editor } = renderWorkspace({ ...catalog, loading: true });

    await user.type(editor, 'Andar();');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.type(screen.getByLabelText('Nome do projeto'), 'Meu robô');
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Preciso das funções para guardar os blocos. Espere elas carregarem e tente de novo.',
    );
    expect(screen.getByText(UNSAVED)).toBeInTheDocument();
    expect(requests).toEqual([]);
  });

  it('explica o limite quando o código é grande demais, sem enviar', async () => {
    const requests = trackProjectRequests();
    const { user, editor } = renderWorkspace();

    await user.click(editor);
    await user.paste('Andar();'.repeat(1251));
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.type(screen.getByLabelText('Nome do projeto'), 'Meu robô');
    await user.keyboard('{Enter}');

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'O código passou de 10.000 caracteres. Divida em projetos menores para guardar.',
    );
    expect(requests).toEqual([]);
  });

  it('se o projeto foi apagado, o próximo "Guardar" cria um novo com o código', async () => {
    const requests = trackProjectRequests();
    const { user, editor } = renderWorkspace();
    await user.type(editor, 'Andar();');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.type(screen.getByLabelText('Nome do projeto'), 'Meu robô');
    await user.keyboard('{Enter}');
    await screen.findByText('Pronto! Projeto guardado.');
    server.use(
      http.put(`${API}/projects/:id`, () => new HttpResponse(null, { status: 404 }), {
        once: true,
      }),
    );

    await user.type(editor, 'Pare();');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Esse projeto foi apagado. Clique em "Guardar" para criar um novo com este código.',
    );

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.type(screen.getByLabelText('Nome do projeto'), 'Meu robô 2');
    await user.keyboard('{Enter}');
    expect(await screen.findByText('Pronto! Projeto guardado.')).toBeInTheDocument();
    expect(requests.map(({ method }) => method)).toEqual(['POST', 'PUT', 'POST']);
    expect(requests[2].body).toMatchObject({ nome: 'Meu robô 2', codigoFonte: 'Andar();Pare();' });
  });

  it('não fecha o diálogo enquanto guarda, porque o projeto seria criado mesmo assim', async () => {
    server.use(http.post(`${API}/projects`, () => delay('infinite')));
    const { user } = renderWorkspace();

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.type(screen.getByLabelText('Nome do projeto'), 'Meu robô');
    await user.keyboard('{Enter}');

    const dialog = screen.getByRole('dialog', { name: 'Guardar projeto' });
    expect(within(dialog).getByRole('button', { name: 'Cancelar' })).toBeDisabled();
    expect(within(dialog).getByRole('button', { name: 'Fechar' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(dialog).toBeInTheDocument();
  });

  it('a resposta de um salvamento lento não toma o lugar do projeto aberto depois', async () => {
    const requests = trackProjectRequests();
    const { user, editor } = renderWorkspace();
    await user.type(editor, 'Andar();');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.type(screen.getByLabelText('Nome do projeto'), 'Meu robô');
    await user.keyboard('{Enter}');
    await screen.findByText('Pronto! Projeto guardado.');
    let respond!: () => void;
    server.use(
      http.put(
        `${API}/projects/:id`,
        async () => {
          await new Promise<void>((resolve) => (respond = resolve));
          return HttpResponse.json({ id: 1, nome: 'Meu robô' });
        },
        { once: true },
      ),
    );

    // Guarda com a rede lenta e, enquanto isso, abre outro projeto.
    await user.type(editor, 'Andar();');
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.click(screen.getByRole('button', { name: 'Abrir outro' }));
    await act(async () => respond());
    await waitFor(() => expect(screen.getByRole('button', { name: 'Guardar' })).toBeEnabled());

    expect(screen.getByText('Outro robô')).toBeInTheDocument();
    expect(screen.queryByText(UNSAVED)).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await waitFor(() => expect(requests).toHaveLength(3));
    expect(requests[2]).toMatchObject({
      method: 'PUT',
      path: '/projects/9',
      body: { codigoFonte: 'Pare();' },
    });
  });

  it('cancelar fecha o diálogo sem guardar', async () => {
    const requests = trackProjectRequests();
    const { user } = renderWorkspace();

    await user.click(screen.getByRole('button', { name: 'Guardar' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByText('Projeto sem nome')).toBeInTheDocument();
    expect(requests).toEqual([]);
  });
});
