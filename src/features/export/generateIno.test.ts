import { describe, expect, it } from 'vitest';
import { validateCode } from '../editor/parser';
import type { FunctionSummary } from '../functions/functionsApi';
import { generateIno, inoFileName } from './generateIno';

function fn(nome: string, codigoArduino: string): FunctionSummary {
  return {
    id: 0,
    nome,
    descricao: '',
    codigoArduino,
    blocoDefinicao: { type: nome, message0: `${nome}();` },
  };
}

// Mesmo formato do seed do backend: template string indentada.
const catalog = new Map(
  [
    fn(
      'ParaFrente',
      `
      void ParaFrente() {
        digitalWrite(5, HIGH);
        digitalWrite(6, HIGH);
      }`,
    ),
    fn('Pare', 'void Pare() {\n  digitalWrite(5, LOW);\n}'),
    fn('VireEsquerda', 'void VireEsquerda() {}'),
  ].map((item) => [item.nome, item]),
);

const ino = (source: string) =>
  generateIno(validateCode(source, [...catalog.keys()]).calls, catalog);

describe('generateIno', () => {
  it('gera o .ino com as funções usadas e as chamadas no loop', () => {
    expect(ino('ParaFrente();\nPare();')).toMatchInlineSnapshot(`
      "// Gerado pelo Code to Blocks

      void ParaFrente() {
        digitalWrite(5, HIGH);
        digitalWrite(6, HIGH);
      }

      void Pare() {
        digitalWrite(5, LOW);
      }

      void setup() {
        pinMode(5, OUTPUT);
        pinMode(6, OUTPUT);
      }

      void loop() {
        ParaFrente();
        Pare();
      }
      "
    `);
  });

  it('inclui cada definição uma vez só e nenhuma função não usada', () => {
    const result = ino('Pare(); ParaFrente(); Pare();');

    expect(result.match(/void Pare\(\)/g)).toHaveLength(1);
    expect(result.match(/void ParaFrente\(\)/g)).toHaveLength(1);
    expect(result).not.toContain('VireEsquerda');
    expect(result).toContain('void loop() {\n  Pare();\n  ParaFrente();\n  Pare();\n}');
  });
});

describe('inoFileName', () => {
  it.each([
    ['Meu Robô!', 'Meu_Robo.ino'],
    ['  corrida  final ', 'corrida_final.ino'],
    ['', 'projeto.ino'],
    ['???', 'projeto.ino'],
  ])('%j → %s', (nome, esperado) => {
    expect(inoFileName(nome)).toBe(esperado);
  });
});
