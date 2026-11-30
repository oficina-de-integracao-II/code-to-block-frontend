import axios from 'axios';

/** Texto do toast de erro do protótipo, para quando o servidor nem responde. */
export const CONNECTION_LOST_MESSAGE = 'Perdi a conexão. Vamos tentar de novo?';

/**
 * Mensagem de uma ação que falhou: sem resposta do servidor (erro de rede), o
 * aviso de conexão; nos outros casos (erro do servidor ou do próprio app), a
 * mensagem da ação.
 */
export function apiErrorMessage(error: unknown, fallback: string) {
  const isNetworkError = axios.isAxiosError(error) && !error.response;

  return isNetworkError ? CONNECTION_LOST_MESSAGE : fallback;
}
