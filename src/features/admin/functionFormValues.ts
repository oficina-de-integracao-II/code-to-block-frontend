import axios from 'axios';
import { apiErrorMessage } from '../../services/apiErrors';
import type {
  BlocklyBlockDefinition,
  FunctionDetails,
  FunctionInput,
} from '../functions/functionsApi';

/** Campos do formulário, todos como texto; os de JSON são lidos ao salvar. */
export type FunctionFormValues = {
  nome: string;
  descricao: string;
  parametros: string;
  codigoArduino: string;
  blocoDefinicao: string;
};

export type FunctionField = keyof FunctionFormValues;

export type FieldErrors = Partial<Record<FunctionField, string>>;

const FIELDS: FunctionField[] = [
  'nome',
  'descricao',
  'parametros',
  'codigoArduino',
  'blocoDefinicao',
];

const toJson = (value: unknown) => JSON.stringify(value, null, 2);

/** Ponto de partida de uma função nova, com o formato que o painel espera. */
export const EMPTY_FUNCTION_FORM: FunctionFormValues = {
  nome: '',
  descricao: '',
  parametros: 'null',
  codigoArduino: '',
  blocoDefinicao: toJson({
    type: '',
    message0: '',
    previousStatement: null,
    nextStatement: null,
    colour: 230,
  }),
};

export function toFormValues(fn: FunctionDetails): FunctionFormValues {
  return {
    nome: fn.nome,
    descricao: fn.descricao,
    // Numa linha só, como o campo do protótipo.
    parametros: JSON.stringify(fn.parametros ?? null),
    codigoArduino: fn.codigoArduino,
    blocoDefinicao: toJson(fn.blocoDefinicao),
  };
}

/** Lê a definição do bloco digitada, ou `null` se ela ainda não é um objeto JSON. */
export function parseBlockDefinition(text: string): BlocklyBlockDefinition | null {
  try {
    const value: unknown = JSON.parse(text);
    return value && typeof value === 'object' && !Array.isArray(value)
      ? (value as BlocklyBlockDefinition)
      : null;
  } catch {
    return null;
  }
}

/**
 * Monta o corpo enviado à API. Os campos de JSON precisam ser lidos antes;
 * o resto é validado pelo backend, que responde com o campo de cada erro.
 */
export function toFunctionInput(
  values: FunctionFormValues,
):
  | { input: FunctionInput; errors?: undefined }
  | { input?: undefined; errors: FieldErrors } {
  const errors: FieldErrors = {};
  const blocoDefinicao = parseBlockDefinition(values.blocoDefinicao);
  let parametros: unknown = null;

  if (!blocoDefinicao) {
    errors.blocoDefinicao = 'A definição do bloco precisa ser um objeto JSON, entre { }.';
  }

  if (values.parametros.trim()) {
    try {
      parametros = JSON.parse(values.parametros);
    } catch {
      errors.parametros = 'Esse JSON tem um erro. Deixe vazio ou escreva null para não usar.';
    }
  }

  if (!blocoDefinicao || errors.parametros) return { errors };

  return {
    input: {
      nome: values.nome,
      descricao: values.descricao,
      codigoArduino: values.codigoArduino,
      blocoDefinicao,
      parametros,
    },
  };
}

const SAVE_ERROR_MESSAGE = 'Não deu para salvar a função. Confira os campos e tente de novo.';

/** Campo a que se refere uma mensagem do backend (ver o DTO de funções). */
function fieldOf(message: string): FunctionField | undefined {
  // Validação: as mensagens começam pelo campo, como "nome deve…" e
  // "blocoDefinicao inválido: …".
  const field = FIELDS.find((name) => new RegExp(`^${name}\\b`).test(message));
  if (field) return field;

  // Conflito (409): nome ou tipo de bloco repetido no catálogo.
  if (message.includes('tipo de bloco')) return 'blocoDefinicao';
  if (message.includes('com esse nome')) return 'nome';
  return undefined;
}

/**
 * O backend recusou o que foi enviado (4xx). A mensagem geral fica no formulário,
 * junto dos campos, porque tentar de novo sem mudar nada não resolve. Erros de
 * rede e do servidor (5xx) viram toast.
 */
export function isApiRejection(error: unknown) {
  return axios.isAxiosError(error) && error.response !== undefined && error.response.status < 500;
}

/**
 * Separa os erros do backend por campo, para mostrá-los no formulário. O que
 * não é de um campo (ou a falta de conexão) vira uma mensagem geral.
 */
export function apiFieldErrors(error: unknown): { fields: FieldErrors; general?: string } {
  if (!axios.isAxiosError(error) || !error.response) {
    return { fields: {}, general: apiErrorMessage(error, SAVE_ERROR_MESSAGE) };
  }

  // O backend confere o perfil atual, e a tela usa o do login: quem deixou de
  // ser ADMIN recebe 403, e conferir os campos não resolve.
  if (error.response.status === 403) {
    return {
      fields: {},
      general:
        'Você não tem mais permissão para mudar o catálogo. Entre de novo para continuar.',
    };
  }

  const message = error.response.data?.message;
  const fields: FieldErrors = {};
  const others: string[] = [];

  for (const text of Array.isArray(message) ? message : [message]) {
    if (typeof text !== 'string') continue;
    const field = fieldOf(text);
    if (field && !fields[field]) fields[field] = text;
    else if (!field) others.push(text);
  }

  const general = others.length || !Object.keys(fields).length ? SAVE_ERROR_MESSAGE : undefined;

  return { fields, general };
}
