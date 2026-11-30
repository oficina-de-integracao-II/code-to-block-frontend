// @vitest-environment node
import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import {
  apiFieldErrors,
  isApiRejection,
  EMPTY_FUNCTION_FORM,
  parseBlockDefinition,
  toFormValues,
  toFunctionInput,
} from './functionFormValues';

/** Erro do axios com a resposta do backend, no formato `ApiError`. */
function apiError(status: number, message: string | string[]) {
  const config = { headers: new AxiosHeaders() };
  return new AxiosError('erro', undefined, config, undefined, {
    status,
    statusText: '',
    headers: {},
    config,
    data: { statusCode: status, message },
  });
}

const values = {
  nome: 'Andar',
  descricao: 'Move o robô para frente.',
  parametros: 'null',
  codigoArduino: 'void Andar() {}',
  blocoDefinicao: '{ "type": "andar", "message0": "Andar();" }',
};

describe('toFunctionInput', () => {
  it('lê os campos de JSON e monta o corpo da API', () => {
    expect(toFunctionInput({ ...values, parametros: '{ "velocidade": 128 }' })).toEqual({
      input: {
        nome: 'Andar',
        descricao: 'Move o robô para frente.',
        codigoArduino: 'void Andar() {}',
        blocoDefinicao: { type: 'andar', message0: 'Andar();' },
        parametros: { velocidade: 128 },
      },
    });
  });

  it('envia null quando os parâmetros ficam vazios', () => {
    expect(toFunctionInput({ ...values, parametros: '  ' }).input?.parametros).toBeNull();
  });

  it('aponta o campo quando o JSON tem erro, sem montar o corpo', () => {
    expect(toFunctionInput({ ...values, parametros: '{ velocidade }' }).errors).toEqual({
      parametros: 'Esse JSON tem um erro. Deixe vazio ou escreva null para não usar.',
    });
    expect(toFunctionInput({ ...values, blocoDefinicao: '[1, 2]' }).errors).toEqual({
      blocoDefinicao: 'A definição do bloco precisa ser um objeto JSON, entre { }.',
    });
  });
});

describe('toFormValues', () => {
  it('mostra os campos de JSON formatados, e null quando não há parâmetros', () => {
    const form = toFormValues({
      id: 1,
      nome: 'Andar',
      descricao: 'Move.',
      codigoArduino: 'void Andar() {}',
      blocoDefinicao: { type: 'andar', message0: 'Andar();' },
    });

    expect(form.parametros).toBe('null');
    expect(form.blocoDefinicao).toBe('{\n  "type": "andar",\n  "message0": "Andar();"\n}');
  });

  it('começa uma função nova com uma definição de bloco válida para editar', () => {
    expect(parseBlockDefinition(EMPTY_FUNCTION_FORM.blocoDefinicao)).toMatchObject({
      previousStatement: null,
      nextStatement: null,
    });
  });
});

describe('isApiRejection', () => {
  it('é recusa quando o backend responde 4xx', () => {
    expect(isApiRejection(apiError(400, 'nome inválido'))).toBe(true);
    expect(isApiRejection(apiError(403, 'Forbidden resource'))).toBe(true);
  });

  it('não é recusa quando o servidor falha (5xx) ou a conexão cai', () => {
    expect(isApiRejection(apiError(500, 'Internal server error'))).toBe(false);
    expect(isApiRejection(new AxiosError('Network Error'))).toBe(false);
    expect(isApiRejection(new Error('qualquer'))).toBe(false);
  });
});

describe('apiFieldErrors', () => {
  it('leva cada erro de validação do backend ao seu campo', () => {
    const error = apiError(400, [
      'nome deve começar com letra ou _ e conter apenas letras, números ou _',
      'descricao não pode ficar em branco',
      'blocoDefinicao inválido: type: type não pode ser vazio',
    ]);

    expect(apiFieldErrors(error)).toEqual({
      fields: {
        nome: 'nome deve começar com letra ou _ e conter apenas letras, números ou _',
        descricao: 'descricao não pode ficar em branco',
        blocoDefinicao: 'blocoDefinicao inválido: type: type não pode ser vazio',
      },
    });
  });

  it('leva os conflitos de nome e de tipo de bloco aos campos certos', () => {
    expect(apiFieldErrors(apiError(409, 'Já existe uma função com esse nome')).fields).toEqual({
      nome: 'Já existe uma função com esse nome',
    });
    expect(
      apiFieldErrors(apiError(409, 'Já existe uma função com esse tipo de bloco')).fields,
    ).toEqual({ blocoDefinicao: 'Já existe uma função com esse tipo de bloco' });
  });

  it('usa uma mensagem geral para o que não é de um campo', () => {
    expect(apiFieldErrors(apiError(500, 'Internal server error'))).toEqual({
      fields: {},
      general: 'Não deu para salvar a função. Confira os campos e tente de novo.',
    });
  });

  it('explica a falta de permissão em vez de pedir para conferir os campos', () => {
    expect(apiFieldErrors(apiError(403, 'Forbidden resource'))).toEqual({
      fields: {},
      general:
        'Você não tem mais permissão para mudar o catálogo. Entre de novo para continuar.',
    });
  });

  it('guarda só a primeira mensagem de cada campo', () => {
    const error = apiError(400, ['nome deve começar com letra', 'nome must be shorter']);

    expect(apiFieldErrors(error).fields).toEqual({ nome: 'nome deve começar com letra' });
  });

  it('usa a mensagem geral quando a resposta não traz mensagem', () => {
    const config = { headers: new AxiosHeaders() };
    const error = new AxiosError('erro', undefined, config, undefined, {
      status: 500,
      statusText: '',
      headers: {},
      config,
      data: '',
    });

    expect(apiFieldErrors(error).general).toBe(
      'Não deu para salvar a função. Confira os campos e tente de novo.',
    );
  });

  it('avisa quando a conexão cai', () => {
    expect(apiFieldErrors(new AxiosError('Network Error'))).toEqual({
      fields: {},
      general: 'Perdi a conexão. Vamos tentar de novo?',
    });
    // Um erro do próprio app não é culpa da conexão.
    expect(apiFieldErrors(new Error('qualquer')).general).toBe(
      'Não deu para salvar a função. Confira os campos e tente de novo.',
    );
  });
});
