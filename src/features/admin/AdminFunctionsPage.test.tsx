import { act, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import * as Blockly from 'blockly/core';
import { delay, http, HttpResponse } from 'msw';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import { TOAST_DURATION_MS } from '../../components/ui/Toast';
import { ToastProvider } from '../../components/ui/ToastProvider';
import { server } from '../../test/server';
import { AuthContext } from '../auth/AuthContext';
import { FunctionsProvider } from '../functions/FunctionsProvider';
import type { FunctionDetails } from '../functions/functionsApi';
import { AdminFunctionsPage } from './AdminFunctionsPage';

const API = 'http://localhost:3000';

const admin = { id: 1, nome: 'Ana', email: 'ana@email.com', role: 'ADMIN' as const };

type Request = { method: string; path: string; body?: unknown };

/** Catálogo no "servidor", que responde como o backend e guarda o que mudou. */
function mockCatalog(initial: FunctionDetails[]) {
  const catalog = initial.map((fn) => ({ ...fn }));
  const requests: Request[] = [];
  let nextId = 100;

  server.use(
    http.get(`${API}/functions`, () => HttpResponse.json(catalog)),
    http.get(`${API}/functions/:id`, ({ params }) =>
      HttpResponse.json(catalog.find((fn) => fn.id === Number(params.id))),
    ),
    http.post(`${API}/functions`, async ({ request }) => {
      const body = (await request.json()) as Omit<FunctionDetails, 'id'>;
      requests.push({ method: 'POST', path: '/functions', body });
      const created = { id: nextId++, ...body };
      catalog.push(created);
      return HttpResponse.json(created, { status: 201 });
    }),
    http.put(`${API}/functions/:id`, async ({ params, request }) => {
      const body = (await request.json()) as Omit<FunctionDetails, 'id'>;
      requests.push({ method: 'PUT', path: `/functions/${params.id}`, body });
      const index = catalog.findIndex((fn) => fn.id === Number(params.id));
      catalog[index] = { id: Number(params.id), ...body };
      return HttpResponse.json(catalog[index]);
    }),
    http.delete(`${API}/functions/:id`, ({ params }) => {
      requests.push({ method: 'DELETE', path: `/functions/${params.id}` });
      catalog.splice(catalog.findIndex((fn) => fn.id === Number(params.id)), 1);
      return new HttpResponse(null, { status: 204 });
    }),
  );

  return { requests };
}

const andar: FunctionDetails = {
  id: 1,
  nome: 'Andar',
  descricao: 'Move o robô para frente.',
  codigoArduino: 'void Andar() {}',
  blocoDefinicao: { type: 'andar', message0: 'Andar();', colour: 230 },
  parametros: { velocidade: 128 },
};

function renderPage() {
  render(
    <MemoryRouter>
      <AuthContext.Provider value={{ user: admin, token: 't', login: () => {}, logout: () => {} }}>
        <ToastProvider>
          <FunctionsProvider>
            <AdminFunctionsPage />
          </FunctionsProvider>
        </ToastProvider>
      </AuthContext.Provider>
    </MemoryRouter>,
  );

  // Com relógio falso, o userEvent precisa avançar o mesmo relógio.
  return vi.isFakeTimers()
    ? userEvent.setup({ advanceTimers: vi.advanceTimersByTime })
    : userEvent.setup();
}

const list = () => screen.getByRole('region', { name: 'Funções do catálogo' });

/** Troca o conteúdo do campo, colando (chaves do JSON não viram teclas especiais). */
async function fill(user: ReturnType<typeof userEvent.setup>, label: string, text: string) {
  const field = screen.getByLabelText(label);
  await user.clear(field);
  await user.click(field);
  await user.paste(text);
}

/** Textos do bloco desenhado na pré-visualização. */
function previewText() {
  const workspace = Blockly.getMainWorkspace() as Blockly.WorkspaceSvg;
  return workspace
    .getTopBlocks(false)
    .map((block) => block.inputList[0].fieldRow.map((field) => field.getText()).join(''));
}

describe('AdminFunctionsPage', () => {
  it('cria uma função (POST), com a pré-visualização do bloco', async () => {
    const { requests } = mockCatalog([andar]);
    const user = renderPage();
    expect(await within(list()).findByText('Andar')).toBeInTheDocument();

    expect(screen.getByRole('heading', { name: 'Nova função' })).toBeInTheDocument();
    await fill(user, 'Nome', 'Pare');
    await fill(user, 'Descrição', 'Para o robô.');
    await fill(user, 'Código Arduino', 'void Pare() {}');
    await fill(
      user,
      'Definição do bloco (JSON Blockly)',
      '{ "type": "pare", "message0": "Pare();" }',
    );
    await waitFor(() => expect(previewText()).toEqual(['Pare();']));

    await user.click(screen.getByRole('button', { name: 'Salvar função' }));

    expect(await screen.findByText('Pronto! Função salva.')).toBeInTheDocument();
    expect(await screen.findByRole('heading', { name: 'Editar função: Pare' })).toBeVisible();
    expect(within(list()).getByText('Pare')).toBeInTheDocument();
    expect(requests).toEqual([
      {
        method: 'POST',
        path: '/functions',
        body: {
          nome: 'Pare',
          descricao: 'Para o robô.',
          codigoArduino: 'void Pare() {}',
          blocoDefinicao: { type: 'pare', message0: 'Pare();' },
          parametros: null,
        },
      },
    ]);
  });

  it('edita uma função (PUT) a partir dos detalhes guardados', async () => {
    const { requests } = mockCatalog([andar]);
    const user = renderPage();

    await user.click(await within(list()).findByRole('button', { name: 'Editar "Andar"' }));

    expect(await screen.findByRole('heading', { name: 'Editar função: Andar' })).toBeVisible();
    expect(screen.getByLabelText('Nome')).toHaveValue('Andar');
    expect(screen.getByLabelText('Parâmetros (JSON, opcional)')).toHaveValue(
      '{"velocidade":128}',
    );
    await waitFor(() => expect(previewText()).toEqual(['Andar();']));

    await fill(user, 'Descrição', 'Anda um passo.');
    await user.click(screen.getByRole('button', { name: 'Salvar função' }));

    expect(await screen.findByText('Pronto! Função salva.')).toBeInTheDocument();
    expect(requests).toEqual([
      {
        method: 'PUT',
        path: '/functions/1',
        body: { ...andar, id: undefined, descricao: 'Anda um passo.' },
      },
    ]);
    // O formulário recomeça com o que foi salvo.
    expect(await screen.findByLabelText('Descrição')).toHaveValue('Anda um passo.');
  });

  it('apaga uma função só depois da confirmação (DELETE)', async () => {
    const { requests } = mockCatalog([andar]);
    const user = renderPage();

    await user.click(await within(list()).findByRole('button', { name: 'Apagar "Andar"' }));
    const confirm = screen.getByRole('alertdialog', { name: 'Apagar "Andar"?' });
    await user.click(within(confirm).getByRole('button', { name: 'Voltar' }));
    expect(requests).toEqual([]);

    await user.click(within(list()).getByRole('button', { name: 'Apagar "Andar"' }));
    await user.click(screen.getByRole('button', { name: 'Apagar' }));

    expect(await screen.findByText('Função apagada.')).toBeInTheDocument();
    await waitFor(() => expect(within(list()).queryByText('Andar')).not.toBeInTheDocument());
    expect(requests).toEqual([{ method: 'DELETE', path: '/functions/1' }]);
  });

  it('mantém a lista na tela enquanto recarrega o catálogo', async () => {
    const pare = { ...andar, id: 2, nome: 'Pare', blocoDefinicao: { type: 'pare', message0: '' } };
    mockCatalog([andar, pare]);
    const user = renderPage();

    await user.click(await within(list()).findByRole('button', { name: 'Apagar "Andar"' }));
    // O catálogo atualizado demora a chegar.
    server.use(
      http.get(
        `${API}/functions`,
        async () => {
          await delay(300);
          return HttpResponse.json([pare]);
        },
        { once: true },
      ),
    );
    await user.click(screen.getByRole('button', { name: 'Apagar' }));

    expect(await screen.findByText('Função apagada.')).toBeInTheDocument();
    expect(within(list()).getByText('Pare')).toBeInTheDocument();
    expect(within(list()).queryByText('Carregando funções...')).not.toBeInTheDocument();
    await waitFor(() => expect(within(list()).queryByText('Andar')).not.toBeInTheDocument());
  });

  it('mostra nos campos os erros de validação do backend', async () => {
    mockCatalog([andar]);
    server.use(
      http.post(`${API}/functions`, () =>
        HttpResponse.json(
          {
            statusCode: 400,
            message: [
              'nome deve começar com letra ou _ e conter apenas letras, números ou _',
              'codigoArduino não pode ficar em branco',
            ],
          },
          { status: 400 },
        ),
      ),
    );
    const user = renderPage();
    await within(list()).findByText('Andar');

    await fill(user, 'Nome', '2Andar');
    await user.click(screen.getByRole('button', { name: 'Salvar função' }));

    const nome = screen.getByLabelText('Nome');
    expect(await screen.findByText(/nome deve começar com letra/)).toBeInTheDocument();
    expect(nome).toHaveAttribute('aria-invalid', 'true');
    expect(nome).toHaveAccessibleDescription(
      'nome deve começar com letra ou _ e conter apenas letras, números ou _',
    );
    expect(screen.getByLabelText('Código Arduino')).toHaveAccessibleDescription(
      'codigoArduino não pode ficar em branco',
    );

    // Corrigir o campo tira o erro dele.
    await user.type(nome, 'x');
    expect(nome).toHaveAttribute('aria-invalid', 'false');
  });

  it('mostra no campo nome o conflito com uma função que já existe', async () => {
    mockCatalog([andar]);
    server.use(
      http.post(`${API}/functions`, () =>
        HttpResponse.json(
          { statusCode: 409, message: 'Já existe uma função com esse nome' },
          { status: 409 },
        ),
      ),
    );
    const user = renderPage();
    await within(list()).findByText('Andar');

    await fill(user, 'Nome', 'Andar');
    await user.click(screen.getByRole('button', { name: 'Salvar função' }));

    expect(await screen.findByText('Já existe uma função com esse nome')).toBeInTheDocument();
    expect(screen.getByLabelText('Nome')).toHaveAttribute('aria-invalid', 'true');
  });

  it('aponta o JSON com erro sem enviar nada, e a prévia pede a correção', async () => {
    const { requests } = mockCatalog([andar]);
    const user = renderPage();
    await within(list()).findByText('Andar');

    await fill(user, 'Definição do bloco (JSON Blockly)', '{ "type": ');
    expect(screen.getByText('Corrija o JSON da definição para ver o bloco.')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Salvar função' }));

    expect(screen.getByLabelText('Definição do bloco (JSON Blockly)')).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(requests).toEqual([]);
  });

  it('cancelar volta o formulário ao que estava salvo, e "+ Nova função" limpa', async () => {
    mockCatalog([andar]);
    const user = renderPage();

    await user.click(await within(list()).findByRole('button', { name: 'Editar "Andar"' }));
    await screen.findByRole('heading', { name: 'Editar função: Andar' });
    await fill(user, 'Parâmetros (JSON, opcional)', '{"velocidade":200}');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(await screen.findByLabelText('Parâmetros (JSON, opcional)')).toHaveValue(
      '{"velocidade":128}',
    );

    await user.click(screen.getByRole('button', { name: '+ Nova função' }));
    expect(screen.getByRole('heading', { name: 'Nova função' })).toBeInTheDocument();
    await fill(user, 'Nome', 'Rascunho');
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(screen.getByLabelText('Nome')).toHaveValue('');
  });

  it('apagar a função em edição volta para uma função nova', async () => {
    mockCatalog([andar]);
    const user = renderPage();

    await user.click(await within(list()).findByRole('button', { name: 'Editar "Andar"' }));
    await screen.findByRole('heading', { name: 'Editar função: Andar' });
    await user.click(within(list()).getByRole('button', { name: 'Apagar "Andar"' }));
    await user.click(screen.getByRole('button', { name: 'Apagar' }));

    expect(await screen.findByRole('heading', { name: 'Nova função' })).toBeInTheDocument();
  });

  it('ignora os detalhes que chegam depois de trocar de função', async () => {
    const pare = { ...andar, id: 2, nome: 'Pare', blocoDefinicao: { type: 'pare', message0: 'P' } };
    mockCatalog([andar, pare]);
    // Respostas lentas: a de "Andar" falha e a de "Pare" dá certo, as duas tarde demais.
    server.use(
      http.get(`${API}/functions/:id`, async ({ params }) => {
        await delay(300);
        return params.id === '1'
          ? new HttpResponse(null, { status: 500 })
          : HttpResponse.json(pare);
      }),
    );
    const user = renderPage();

    await user.click(await within(list()).findByRole('button', { name: 'Editar "Andar"' }));
    await user.click(within(list()).getByRole('button', { name: 'Editar "Pare"' }));
    await user.click(screen.getByRole('button', { name: '+ Nova função' }));
    await new Promise((resolve) => setTimeout(resolve, 600));

    expect(screen.getByRole('heading', { name: 'Nova função' })).toBeInTheDocument();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });

  it('avisa quando não consegue carregar a função', async () => {
    mockCatalog([andar]);
    server.use(
      http.get(`${API}/functions/:id`, () => new HttpResponse(null, { status: 500 })),
    );
    const user = renderPage();

    await user.click(await within(list()).findByRole('button', { name: 'Editar "Andar"' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não deu para carregar a função. Escolha outra ou tente de novo.',
    );
  });

  it('mostra uma mensagem geral para o erro que não é de um campo', async () => {
    mockCatalog([andar]);
    server.use(
      http.post(`${API}/functions`, () =>
        HttpResponse.json({ statusCode: 500, message: 'Internal server error' }, { status: 500 }),
      ),
    );
    const user = renderPage();
    await within(list()).findByText('Andar');

    await user.click(screen.getByRole('button', { name: 'Salvar função' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não deu para salvar a função. Confira os campos e tente de novo.',
    );
  });

  it('mantém no formulário a recusa que não aponta um campo, em vez de um toast', async () => {
    mockCatalog([andar]);
    server.use(
      http.post(`${API}/functions`, () =>
        HttpResponse.json({ statusCode: 400, message: ['algo que o formulário não conhece'] }, {
          status: 400,
        }),
      ),
    );
    const user = renderPage();
    await within(list()).findByText('Andar');

    await user.click(screen.getByRole('button', { name: 'Salvar função' }));

    // Dentro do formulário (o toast fica fora dele), até a próxima tentativa.
    const form = screen.getByRole('region', { name: 'Nova função' });
    expect(await within(form).findByRole('alert')).toHaveTextContent(
      'Não deu para salvar a função. Confira os campos e tente de novo.',
    );
  });

  it('mostra o erro ao carregar o catálogo e permite tentar de novo', async () => {
    mockCatalog([andar]);
    server.use(
      http.get(`${API}/functions`, () => new HttpResponse(null, { status: 500 }), { once: true }),
    );
    const user = renderPage();

    expect(await within(list()).findByRole('alert')).toBeInTheDocument();
    await user.click(within(list()).getByRole('button', { name: 'Tentar de novo' }));
    expect(await within(list()).findByText('Andar')).toBeInTheDocument();
  });

  it('avisa quando o catálogo ainda está vazio', async () => {
    mockCatalog([]);
    renderPage();

    expect(
      await within(list()).findByText(
        'O catálogo ainda está vazio. Use "+ Nova função" para criar a primeira.',
      ),
    ).toBeInTheDocument();
  });

  it('avisa pela notificação quando a conexão cai ao salvar', async () => {
    mockCatalog([andar]);
    server.use(http.post(`${API}/functions`, () => HttpResponse.error()));
    const user = renderPage();
    await within(list()).findByText('Andar');

    await user.click(screen.getByRole('button', { name: 'Salvar função' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Perdi a conexão. Vamos tentar de novo?',
    );
  });

  it('o aviso de sucesso some depois do tempo do protótipo', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    onTestFinished(() => {
      vi.useRealTimers();
    });
    mockCatalog([andar]);
    const user = renderPage();

    await user.click(await within(list()).findByRole('button', { name: 'Apagar "Andar"' }));
    await user.click(screen.getByRole('button', { name: 'Apagar' }));
    expect(await screen.findByText('Função apagada.')).toBeInTheDocument();

    act(() => vi.advanceTimersByTime(TOAST_DURATION_MS));
    expect(screen.queryByText('Função apagada.')).not.toBeInTheDocument();
  });

  it('avisa quando não consegue apagar', async () => {
    mockCatalog([andar]);
    server.use(
      http.delete(`${API}/functions/:id`, () => new HttpResponse(null, { status: 500 })),
    );
    const user = renderPage();

    await user.click(await within(list()).findByRole('button', { name: 'Apagar "Andar"' }));
    await user.click(screen.getByRole('button', { name: 'Apagar' }));

    const message = await screen.findByText('Não deu para apagar a função. Tente de novo.');
    expect(message).toBeVisible();
    expect(within(list()).getByText('Andar')).toBeInTheDocument();
  });

  it('trava a lista enquanto salva, para a resposta não ir para outra função', async () => {
    mockCatalog([andar]);
    server.use(http.put(`${API}/functions/:id`, () => delay('infinite')));
    const user = renderPage();
    await user.click(await within(list()).findByRole('button', { name: 'Editar "Andar"' }));
    await screen.findByRole('region', { name: 'Editar função: Andar' });

    await user.click(screen.getByRole('button', { name: 'Salvar função' }));

    expect(within(list()).getByRole('button', { name: '+ Nova função' })).toBeDisabled();
    expect(within(list()).getByRole('button', { name: 'Editar "Andar"' })).toBeDisabled();
    expect(within(list()).getByRole('button', { name: 'Apagar "Andar"' })).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();
  });

  it('não fecha a confirmação enquanto a função é apagada', async () => {
    mockCatalog([andar]);
    server.use(http.delete(`${API}/functions/:id`, () => delay('infinite')));
    const user = renderPage();

    await user.click(await within(list()).findByRole('button', { name: 'Apagar "Andar"' }));
    await user.click(screen.getByRole('button', { name: 'Apagar' }));

    const confirm = screen.getByRole('alertdialog', { name: 'Apagar "Andar"?' });
    expect(within(confirm).getByRole('button', { name: 'Apagando…' })).toBeDisabled();
    expect(within(confirm).getByRole('button', { name: 'Voltar' })).toBeDisabled();
    await user.keyboard('{Escape}');
    expect(confirm).toBeInTheDocument();
  });

  it('trata como apagada a função que já tinha sido removida (404)', async () => {
    const { requests } = mockCatalog([andar]);
    server.use(
      http.delete(`${API}/functions/:id`, ({ params }) => {
        requests.push({ method: 'DELETE', path: `/functions/${params.id}` });
        return HttpResponse.json({ message: 'Função não encontrada' }, { status: 404 });
      }),
      http.get(`${API}/functions`, () =>
        HttpResponse.json(
          requests.some(({ method }) => method === 'DELETE') ? [] : [andar],
        ),
      ),
    );
    const user = renderPage();
    await user.click(await within(list()).findByRole('button', { name: 'Editar "Andar"' }));
    await screen.findByRole('region', { name: 'Editar função: Andar' });

    await user.click(within(list()).getByRole('button', { name: 'Apagar "Andar"' }));
    await user.click(screen.getByRole('button', { name: 'Apagar' }));

    expect(await screen.findByText('Função apagada.')).toBeInTheDocument();
    await waitFor(() => expect(within(list()).queryByText('Andar')).not.toBeInTheDocument());
    expect(screen.getByRole('region', { name: 'Nova função' })).toBeInTheDocument();
  });
});
