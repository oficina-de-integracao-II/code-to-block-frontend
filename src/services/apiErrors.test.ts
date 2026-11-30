// @vitest-environment node
import { AxiosError, AxiosHeaders } from 'axios';
import { describe, expect, it } from 'vitest';
import { apiErrorMessage, CONNECTION_LOST_MESSAGE } from './apiErrors';

const FALLBACK = 'Não deu para guardar o projeto. Tente de novo.';

describe('apiErrorMessage', () => {
  it('avisa da conexão quando o servidor nem responde (erro de rede)', () => {
    expect(apiErrorMessage(new AxiosError('Network Error'), FALLBACK)).toBe(
      CONNECTION_LOST_MESSAGE,
    );
  });

  it('usa a mensagem da ação quando o servidor responde com erro', () => {
    const config = { headers: new AxiosHeaders() };
    const error = new AxiosError('erro', undefined, config, undefined, {
      status: 500,
      statusText: '',
      headers: {},
      config,
      data: '',
    });

    expect(apiErrorMessage(error, FALLBACK)).toBe(FALLBACK);
  });

  it('não culpa a conexão por um erro do próprio app', () => {
    expect(apiErrorMessage(new Error('falha ao montar os blocos'), FALLBACK)).toBe(FALLBACK);
  });
});
