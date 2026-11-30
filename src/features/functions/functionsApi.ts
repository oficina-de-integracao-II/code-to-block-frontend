import axios from 'axios';
import { api } from '../../services/api';

export type BlocklyArg = Record<string, unknown>;

export type BlocklyBlockDefinition = {
  type: string;
  message0: string;
  args0?: BlocklyArg[];
  [key: string]: unknown;
};

export type FunctionSummary = {
  id: number;
  nome: string;
  descricao: string;
  codigoArduino: string;
  blocoDefinicao: BlocklyBlockDefinition;
};

export function listFunctions() {
  return api.get<FunctionSummary[]>('/functions');
}

export type FunctionParameter = {
  nome: string;
  tipo?: string;
  descricao?: string;
};

/** `parametros` é JSON livre e opcional no contrato (openapi.yaml). */
export type FunctionDetails = FunctionSummary & {
  parametros?: unknown;
};

export function getFunction(id: number) {
  return api.get<FunctionDetails>(`/functions/${id}`);
}

/** Corpo de `POST /functions` e `PUT /functions/{id}`, restritos ao perfil ADMIN. */
export type FunctionInput = {
  nome: string;
  descricao: string;
  codigoArduino: string;
  blocoDefinicao: BlocklyBlockDefinition;
  /** `null` limpa o valor guardado. */
  parametros: unknown;
};

/** Limite de `nome` no contrato do backend. */
export const FUNCTION_NAME_MAX_LENGTH = 64;

export function createFunction(input: FunctionInput) {
  return api.post<FunctionDetails>('/functions', input);
}

export function updateFunction(id: number, input: FunctionInput) {
  return api.put<FunctionDetails>(`/functions/${id}`, input);
}

export function deleteFunction(id: number) {
  return api.delete(`/functions/${id}`);
}

/** A função não existe mais: foi apagada em outra aba ou pela API. */
export function isFunctionNotFound(error: unknown) {
  return axios.isAxiosError(error) && error.response?.status === 404;
}
