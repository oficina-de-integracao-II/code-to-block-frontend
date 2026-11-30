import type { FunctionCallNode } from '../editor/parser';
import type { FunctionSummary } from '../functions/functionsApi';

/** Pinos dos motores, fixos no robô: os mesmos usados pelas funções do catálogo. */
const MOTOR_PINS = [5, 6];

/** O catálogo guarda o código indentado: tira a indentação comum e as linhas vazias das pontas. */
function dedent(code: string) {
  const lines = code.replace(/^\s*\n|\n\s*$/g, '').split('\n');
  const indent = Math.min(...lines.filter((line) => line.trim()).map((line) => line.search(/\S/)));

  return lines.map((line) => line.slice(indent)).join('\n');
}

/**
 * Monta o `.ino` (RF20): as definições das funções usadas, uma vez cada e na
 * ordem do primeiro uso, o `setup()` que configura os pinos dos motores como
 * saída e as chamadas no `loop()`, na ordem do código.
 */
export function generateIno(
  calls: readonly FunctionCallNode[],
  functionsByName: ReadonlyMap<string, FunctionSummary>,
) {
  const used = [...new Set(calls.map((call) => call.name))].flatMap((name) => {
    const fn = functionsByName.get(name);
    return fn ? [`${dedent(fn.codigoArduino)}\n`] : [];
  });

  return [
    '// Gerado pelo Code to Blocks',
    '',
    ...used,
    'void setup() {',
    ...MOTOR_PINS.map((pin) => `  pinMode(${pin}, OUTPUT);`),
    '}',
    '',
    'void loop() {',
    ...calls.map((call) => `  ${call.name}();`),
    '}',
    '',
  ].join('\n');
}

/** Nome aceito pela IDE do Arduino: sem acentos nem espaços. */
export function inoFileName(projectName: string) {
  const base = projectName
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^A-Za-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '');

  return `${base || 'projeto'}.ino`;
}
