import type { FunctionSummary } from '../functions/functionsApi';
import { tokenize } from './parser';

export type FunctionSuggestion = {
  name: string;
  description: string;
  /** Texto inserido ao aceitar a sugestão. */
  insertText: string;
};

/** Nome sob o cursor, que a sugestão aceita substitui por inteiro. */
export type SuggestionTarget = {
  /** Parte do nome antes do cursor: é o texto que filtra as sugestões. */
  before: string;
  /** Parte do nome depois do cursor, como `Direita` em `Vire|Direita();`. */
  after: string;
  /** O nome já tem `(` depois dele: a sugestão insere só o nome. */
  hasParens: boolean;
};

// Mesmos caracteres de nome do parser, para que `Avançar` seja uma palavra só.
const NAME_BEFORE = /\p{ID_Continue}*$/u;
const NAME_AFTER = /^\p{ID_Continue}*/u;
const PARENS_AFTER = /^\s*\(/;

/**
 * Marca o fim do texto: fora de comentários e de textos entre aspas, ela vira
 * um token próprio; dentro deles, o parser a consome junto com o trecho.
 */
const END_MARK = '\0';

/** Indica se o cursor está no código, e não em um comentário ou texto entre aspas. */
function isInCode(textBeforeCursor: string) {
  return tokenize(textBeforeCursor + END_MARK).at(-1)?.value === END_MARK;
}

/**
 * Nome sob o cursor a partir do texto antes dele (desde o início do código) e
 * do resto da linha. Dentro de comentários não há sugestões (`null`), para que
 * o Enter continue quebrando a linha.
 */
export function findSuggestionTarget(
  textBeforeCursor: string,
  restOfLine: string,
  isFunctionName: (name: string) => boolean,
): SuggestionTarget | null {
  if (!isInCode(textBeforeCursor)) return null;

  const before = NAME_BEFORE.exec(textBeforeCursor)![0];
  const after = NAME_AFTER.exec(restOfLine)![0];
  const hasParens = PARENS_AFTER.test(restOfLine.slice(after.length));

  // Depois do cursor já há um comando, como `Pare();` em `A|Pare();`: a
  // sugestão entra antes dele, sem apagá-lo. Já em `Vire|Direita();`, o
  // `Direita` não é uma função e o nome inteiro é trocado.
  if (after && hasParens && isFunctionName(after)) {
    return { before, after: '', hasParens: false };
  }

  return { before, after, hasParens };
}

/**
 * Funções do catálogo cujo nome começa pelo texto digitado, sem diferenciar
 * maiúsculas e minúsculas, na ordem do catálogo. Sem texto, sugere todas.
 * Aceitar insere `Nome();`, ou só o nome quando os parênteses já existem.
 */
export function suggestFunctions(
  functions: readonly FunctionSummary[],
  typed: string,
  { hasParens = false } = {},
): FunctionSuggestion[] {
  const prefix = typed.toLowerCase();

  return functions
    .filter((fn) => fn.nome.toLowerCase().startsWith(prefix))
    .map((fn) => ({
      name: fn.nome,
      description: fn.descricao,
      insertText: hasParens ? fn.nome : `${fn.nome}();`,
    }));
}
