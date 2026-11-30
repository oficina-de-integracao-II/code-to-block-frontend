import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as Blockly from 'blockly/core';
import { delay, http, HttpResponse } from 'msw';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { TOAST_DURATION_MS } from '../../components/ui/Toast';
import { ToastProvider } from '../../components/ui/ToastProvider';
import { server } from '../../test/server';
import { SyncedBlocksPanel } from '../blocks/SyncedBlocksPanel';
import { CodeEditor } from '../editor/CodeEditor';
import { EditorProvider } from '../editor/EditorProvider';
import { FunctionsContext, type FunctionsContextValue } from '../functions/FunctionsContext';
import type { FunctionSummary } from '../functions/functionsApi';
import { ProjectName } from './ProjectName';
import { ProjectProvider } from './ProjectProvider';
import { ProjectsButton } from './ProjectsButton';
import { PROJECTS_PAGE_SIZE } from './ProjectsDialog';
import type { Project } from './projectsApi';
import { UnsavedChangesNotice } from './UnsavedChangesNotice';

const API = 'http://localhost:3000';

const functions: FunctionSummary[] = ['Andar', 'Pare'].map((nome, index) => ({
  id: index + 1,
  nome,
  descricao: '',
  codigoArduino: '',
  blocoDefinicao: { type: nome.toLowerCase(), message0: `${nome}();` },
}));

const catalog: FunctionsContextValue = {
  functions,
  functionsByName: new Map(functions.map((fn) => [fn.nome, fn])),
  loading: false,
  error: null,
  reload: () => {},
};

function project(id: number, nome: string, codigoFonte = 'Andar();'): Project {
  return {
    id,
    nome,
    codigoFonte,
    estadoBlocos: {},
    criadoEm: '2026-11-30T10:00:00.000Z',
    atualizadoEm: '2026-11-30T10:00:00.000Z',
  };
}

/** Projetos guardados no "servidor": a lista pagina e o DELETE apaga de verdade. */
function mockProjects(initial: Project[]) {
  const stored = [...initial];
  const deleted: number[] = [];

  server.use(
    http.get(`${API}/projects`, ({ request }) => {
      const params = new URL(request.url).searchParams;
      const page = Number(params.get('page'));
      const limit = Number(params.get('limit'));
      const items = stored.slice((page - 1) * limit, page * limit);
      return HttpResponse.json({ items, page, limit, total: stored.length });
    }),
    http.delete(`${API}/projects/:id`, ({ params }) => {
      const id = Number(params.id);
      deleted.push(id);
      stored.splice(stored.findIndex((item) => item.id === id), 1);
      return new HttpResponse(null, { status: 204 });
    }),
  );

  return { deleted };
}

/** Barra, editor e painel de blocos, como na área de trabalho. */
function renderWorkspace() {
  render(
    <ToastProvider>
      <FunctionsContext.Provider value={catalog}>
        <EditorProvider>
          <ProjectProvider>
            <ProjectName />
            <ProjectsButton />
            <UnsavedChangesNotice />
            <CodeEditor />
            <SyncedBlocksPanel />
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

async function openProjectsList(user: ReturnType<typeof userEvent.setup>) {
  await user.click(screen.getByRole('button', { name: 'Projetos' }));
  return screen.getByRole('dialog', { name: 'Meus projetos' });
}

/** Textos dos blocos do painel, de cima para baixo. */
function blockTexts() {
  const workspace = Blockly.getMainWorkspace() as Blockly.WorkspaceSvg;
  return workspace
    .getTopBlocks(true)
    .map((block) => block.inputList[0].fieldRow.map((field) => field.getText()).join(''));
}

describe('ProjectsDialog', () => {
  it('lista os projetos do usuário em páginas', async () => {
    const names = Array.from({ length: PROJECTS_PAGE_SIZE + 1 }, (_, i) => `Projeto ${i + 1}`);
    mockProjects(names.map((nome, index) => project(index + 1, nome)));
    const { user } = renderWorkspace();

    const dialog = await openProjectsList(user);

    expect(await within(dialog).findByText('Projeto 1')).toBeInTheDocument();
    expect(within(dialog).getAllByRole('listitem')).toHaveLength(PROJECTS_PAGE_SIZE);
    expect(within(dialog).getByText('Página 1 de 2')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: '‹ Anterior' })).toBeDisabled();

    await user.click(within(dialog).getByRole('button', { name: 'Próxima ›' }));

    expect(await within(dialog).findByText('Projeto 6')).toBeInTheDocument();
    expect(within(dialog).getByText('Página 2 de 2')).toBeInTheDocument();
    expect(within(dialog).getByRole('button', { name: 'Próxima ›' })).toBeDisabled();

    await user.click(within(dialog).getByRole('button', { name: '‹ Anterior' }));
    expect(await within(dialog).findByText('Projeto 1')).toBeInTheDocument();
  });

  it('abrir um projeto preenche o editor e reconstrói os blocos', async () => {
    mockProjects([project(7, 'Meu robô', 'Andar();\nPare();')]);
    const { user, editor } = renderWorkspace();

    const dialog = await openProjectsList(user);
    await user.click(await within(dialog).findByRole('button', { name: 'Abrir "Meu robô"' }));

    expect(dialog).not.toBeInTheDocument();
    expect(editor).toHaveValue('Andar();\nPare();');
    expect(screen.getByText('Meu robô')).toBeInTheDocument();
    // Acabou de abrir: nada a guardar.
    expect(screen.queryByText('Você mudou coisas e ainda não guardou.')).not.toBeInTheDocument();
    await waitFor(() => expect(blockTexts()).toEqual(['Andar();', 'Pare();']));
  });

  it('pede confirmação antes de descartar alterações não salvas', async () => {
    mockProjects([project(7, 'Meu robô', 'Pare();')]);
    const { user, editor } = renderWorkspace();
    await user.type(editor, 'Andar();');

    let dialog = await openProjectsList(user);
    await user.click(await within(dialog).findByRole('button', { name: 'Abrir "Meu robô"' }));
    const confirm = screen.getByRole('alertdialog', { name: 'Descartar alterações?' });
    expect(confirm).toHaveTextContent('Você mudou coisas e ainda não guardou.');

    // Cancelar volta para a lista, sem mexer no código.
    await user.click(within(confirm).getByRole('button', { name: 'Cancelar' }));
    dialog = screen.getByRole('dialog', { name: 'Meus projetos' });
    expect(editor).toHaveValue('Andar();');

    await user.click(within(dialog).getByRole('button', { name: 'Abrir "Meu robô"' }));
    await user.click(screen.getByRole('button', { name: 'Descartar' }));

    expect(editor).toHaveValue('Pare();');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('apaga um projeto só depois da confirmação', async () => {
    const { deleted } = mockProjects([project(7, 'Meu robô'), project(8, 'Teste de giro')]);
    const { user } = renderWorkspace();

    const dialog = await openProjectsList(user);
    const remove = await within(dialog).findByRole('button', { name: 'Apagar "Teste de giro"' });

    await user.click(remove);
    const confirm = screen.getByRole('alertdialog', { name: 'Apagar "Teste de giro"?' });
    expect(confirm).toHaveTextContent('Isso não pode ser desfeito.');
    await user.click(within(confirm).getByRole('button', { name: 'Voltar' }));
    expect(deleted).toEqual([]);

    await user.click(screen.getByRole('button', { name: 'Apagar "Teste de giro"' }));
    await user.click(screen.getByRole('button', { name: 'Apagar' }));

    const list = await screen.findByRole('dialog', { name: 'Meus projetos' });
    await waitFor(() => expect(within(list).queryByText('Teste de giro')).not.toBeInTheDocument());
    expect(within(list).getByText('Meu robô')).toBeInTheDocument();
    expect(deleted).toEqual([8]);
  });

  it('apagar o único projeto da última página volta para a anterior', async () => {
    const names = Array.from({ length: PROJECTS_PAGE_SIZE + 1 }, (_, i) => `Projeto ${i + 1}`);
    mockProjects(names.map((nome, index) => project(index + 1, nome)));
    const { user } = renderWorkspace();

    const dialog = await openProjectsList(user);
    await user.click(await within(dialog).findByRole('button', { name: 'Próxima ›' }));
    await user.click(await screen.findByRole('button', { name: 'Apagar "Projeto 6"' }));
    await user.click(screen.getByRole('button', { name: 'Apagar' }));

    expect(await screen.findByText('Página 1 de 1')).toBeInTheDocument();
    expect(screen.getByText('Projeto 1')).toBeInTheDocument();
  });

  it('apagar o projeto aberto o desliga: o código fica como não guardado', async () => {
    mockProjects([project(7, 'Meu robô')]);
    const { user } = renderWorkspace();

    let dialog = await openProjectsList(user);
    await user.click(await within(dialog).findByRole('button', { name: 'Abrir "Meu robô"' }));
    dialog = await openProjectsList(user);
    await user.click(await within(dialog).findByRole('button', { name: 'Apagar "Meu robô"' }));
    await user.click(screen.getByRole('button', { name: 'Apagar' }));

    expect(await screen.findByText('Você ainda não guardou nenhum projeto.')).toBeInTheDocument();
    expect(screen.getByText('Projeto sem nome')).toBeInTheDocument();
    expect(screen.getByText('Você mudou coisas e ainda não guardou.')).toBeInTheDocument();
  });

  it('mostra o estado vazio, que leva de volta à área de trabalho', async () => {
    const { user } = renderWorkspace();

    const dialog = await openProjectsList(user);
    const empty = await within(dialog).findByText('Você ainda não guardou nenhum projeto.');
    expect(empty).toBeVisible();
    expect(within(dialog).getByText('Que tal criar o primeiro?')).toBeInTheDocument();

    await user.click(within(dialog).getByRole('button', { name: 'Ir para a área de trabalho' }));
    expect(dialog).not.toBeInTheDocument();
  });

  it('mostra o carregamento enquanto busca os projetos', async () => {
    server.use(http.get(`${API}/projects`, () => delay('infinite')));
    const { user } = renderWorkspace();

    const dialog = await openProjectsList(user);

    expect(within(dialog).getByRole('status')).toHaveTextContent('Procurando seus projetos...');
  });

  it('ignora as respostas que chegam depois de fechar a lista', async () => {
    // Uma de sucesso e uma de erro, cada uma para uma abertura da lista.
    const late = [
      HttpResponse.json({ items: [], page: 1, limit: 5, total: 0 }),
      HttpResponse.error(),
    ];
    server.use(
      http.get(`${API}/projects`, async () => {
        // Bem depois do clique em "Fechar", que leva alguns milissegundos.
        await delay(300);
        return late.shift()!;
      }),
    );
    const { user } = renderWorkspace();

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const dialog = await openProjectsList(user);
      await user.click(within(dialog).getByRole('button', { name: 'Fechar' }));
      await new Promise((resolve) => setTimeout(resolve, 400));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    }
    expect(late).toEqual([]);
  });

  it('pede confirmação ao fechar a aba só com alterações não salvas', async () => {
    const { user, editor } = renderWorkspace();
    const leave = () => window.dispatchEvent(new Event('beforeunload', { cancelable: true }));

    // O navegador mostra o aviso quando o evento é cancelado.
    expect(leave()).toBe(true);
    await user.type(editor, 'Andar();');
    expect(leave()).toBe(false);
  });

  it('mostra o erro ao buscar e permite tentar de novo', async () => {
    mockProjects([project(7, 'Meu robô')]);
    // Registrado por último, vale antes da lista, e só na primeira busca.
    server.use(
      http.get(`${API}/projects`, () => new HttpResponse(null, { status: 500 }), { once: true }),
    );
    const { user } = renderWorkspace();

    const dialog = await openProjectsList(user);
    expect(await within(dialog).findByText('Não deu para buscar seus projetos.')).toBeVisible();

    await user.click(within(dialog).getByRole('button', { name: 'Tentar de novo' }));
    expect(await within(dialog).findByText('Meu robô')).toBeInTheDocument();
  });

  it('avisa quando não consegue apagar, e o aviso some depois', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    mockProjects([project(7, 'Meu robô')]);
    server.use(http.delete(`${API}/projects/:id`, () => new HttpResponse(null, { status: 500 })));
    const { user } = renderWorkspace();

    const dialog = await openProjectsList(user);
    await user.click(await within(dialog).findByRole('button', { name: 'Apagar "Meu robô"' }));
    await user.click(screen.getByRole('button', { name: 'Apagar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não deu para apagar o projeto. Tente de novo.',
    );
    expect(screen.getByRole('dialog', { name: 'Meus projetos' })).toHaveTextContent('Meu robô');

    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('avisa pela notificação quando a conexão cai ao apagar', async () => {
    mockProjects([project(7, 'Meu robô')]);
    server.use(http.delete(`${API}/projects/:id`, () => HttpResponse.error()));
    const { user } = renderWorkspace();

    const dialog = await openProjectsList(user);
    await user.click(await within(dialog).findByRole('button', { name: 'Apagar "Meu robô"' }));
    await user.click(screen.getByRole('button', { name: 'Apagar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Perdi a conexão. Vamos tentar de novo?',
    );
  });

  it('não volta à lista enquanto apaga, porque o projeto seria apagado mesmo assim', async () => {
    mockProjects([project(7, 'Meu robô')]);
    server.use(http.delete(`${API}/projects/:id`, () => delay('infinite')));
    const { user } = renderWorkspace();

    const list = await openProjectsList(user);
    await user.click(await within(list).findByRole('button', { name: 'Apagar "Meu robô"' }));
    await user.click(screen.getByRole('button', { name: 'Apagar' }));

    const confirm = screen.getByRole('alertdialog', { name: 'Apagar "Meu robô"?' });
    expect(within(confirm).getByRole('button', { name: 'Apagando…' })).toBeDisabled();
    expect(within(confirm).getByRole('button', { name: 'Voltar' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(confirm).toBeInTheDocument();
  });

  it('trata como apagado o projeto que já tinha sido removido (404)', async () => {
    const stored = [project(7, 'Meu robô')];
    server.use(
      http.get(`${API}/projects`, () =>
        HttpResponse.json({ items: stored, page: 1, limit: 5, total: stored.length }),
      ),
      http.delete(`${API}/projects/:id`, () => {
        stored.pop();
        return new HttpResponse(null, { status: 404 });
      }),
    );
    const { user } = renderWorkspace();

    const dialog = await openProjectsList(user);
    await user.click(await within(dialog).findByRole('button', { name: 'Apagar "Meu robô"' }));
    await user.click(screen.getByRole('button', { name: 'Apagar' }));

    // A lista volta a ser montada depois da confirmação.
    expect(await screen.findByText('Você ainda não guardou nenhum projeto.')).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
