import { http, HttpResponse } from 'msw';

export const handlers = [
  http.post('http://localhost:3000/auth/register', async ({ request }) => {
    const body = (await request.json()) as { nome: string; email: string; senha: string };

    if (body.email === 'duplicado@email.com') {
      return HttpResponse.json(
        { message: 'E-mail já cadastrado.' },
        { status: 409 },
      );
    }

    return HttpResponse.json(
      {
        accessToken: 'token-teste',
        user: { id: 1, nome: body.nome, email: body.email, role: 'USER' },
      },
      { status: 201 },
    );
  }),

  http.post('http://localhost:3000/auth/login', async ({ request }) => {
    const body = (await request.json()) as { email: string; senha: string };

    if (body.email === 'inexistente@email.com' || body.senha === 'senha-errada') {
      return HttpResponse.json(
        { message: 'E-mail ou senha incorretos.' },
        { status: 401 },
      );
    }

    return HttpResponse.json(
      {
        accessToken: 'token-teste',
        user: { id: 1, nome: 'Ana', email: body.email, role: 'USER' },
      },
      { status: 200 },
    );
  }),

  http.post('http://localhost:3000/auth/google', async ({ request }) => {
    const body = (await request.json()) as { idToken: string };

    if (body.idToken !== 'id-token-valido') {
      return HttpResponse.json(
        { message: 'Token do Google inválido' },
        { status: 401 },
      );
    }

    return HttpResponse.json(
      {
        accessToken: 'token-teste',
        user: { id: 1, nome: 'Ana', email: 'ana@gmail.com', role: 'USER' },
      },
      { status: 200 },
    );
  }),

  http.post('http://localhost:3000/auth/logout', () => {
    return new HttpResponse(null, { status: 204 });
  }),

  http.get('http://localhost:3000/functions', () => {
    return HttpResponse.json([
      {
        id: 1,
        nome: 'Andar',
        descricao: 'Move o robô para frente.',
        codigoArduino: 'digitalWrite(MOTOR_E, HIGH);\ndigitalWrite(MOTOR_D, HIGH);',
        blocoDefinicao: { type: 'andar', message0: 'Andar' },
      },
      {
        id: 2,
        nome: 'VireEsquerda',
        descricao: 'Gira o robô 90° para a esquerda.',
        codigoArduino: 'digitalWrite(MOTOR_E, HIGH);\ndigitalWrite(MOTOR_D, LOW);',
        blocoDefinicao: { type: 'vire_esquerda', message0: 'Vire à esquerda' },
      },
    ]);
  }),

  http.get('http://localhost:3000/functions/:id', ({ params }) => {
    if (params.id === '1') {
      return HttpResponse.json({
        id: 1,
        nome: 'Andar',
        descricao: 'Move o robô para frente.',
        codigoArduino: 'void Andar() {\n  analogWrite(5, 128);\n}',
        blocoDefinicao: { type: 'andar', message0: 'Andar' },
        parametros: { velocidade: 128 },
      });
    }

    if (params.id === '2') {
      return HttpResponse.json({
        id: 2,
        nome: 'VireEsquerda',
        descricao: 'Gira o robô 90° para a esquerda.',
        codigoArduino: 'void VireEsquerda() {}',
        blocoDefinicao: { type: 'vire_esquerda', message0: 'Vire à esquerda' },
        parametros: null,
      });
    }

    return HttpResponse.json({ message: 'Função não encontrada' }, { status: 404 });
  }),

  // Projetos: o corpo volta com o id e as datas, como no contrato (openapi.yaml).
  http.post('http://localhost:3000/projects', async ({ request }) => {
    const body = (await request.json()) as Record<string, unknown>;

    return HttpResponse.json(
      {
        id: 1,
        ...body,
        criadoEm: '2026-11-30T12:00:00.000Z',
        atualizadoEm: '2026-11-30T12:00:00.000Z',
      },
      { status: 201 },
    );
  }),

  // Sem projetos guardados; os testes registram a lista que precisam.
  http.get('http://localhost:3000/projects', ({ request }) => {
    const params = new URL(request.url).searchParams;
    const page = Number(params.get('page'));
    const limit = Number(params.get('limit'));

    return HttpResponse.json({ items: [], page, limit, total: 0 });
  }),

  http.put('http://localhost:3000/projects/:id', async ({ params, request }) => {
    const body = (await request.json()) as Record<string, unknown>;

    return HttpResponse.json({
      id: Number(params.id),
      ...body,
      criadoEm: '2026-11-30T12:00:00.000Z',
      atualizadoEm: '2026-11-30T12:05:00.000Z',
    });
  }),

  http.get('http://localhost:3000/api/blocks', () => {
    return HttpResponse.json({
      blocks: [
        {
          id: 'move-forward',
          name: 'Mover para frente',
          category: 'movement',
        },
        {
          id: 'turn-right',
          name: 'Virar à direita',
          category: 'movement',
        },
      ],
    });
  }),
];