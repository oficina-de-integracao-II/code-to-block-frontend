import * as Blockly from 'blockly/core';
import { describe, expect, it } from 'vitest';
import './blocklySetup';
import { blockColour, DEFAULT_BLOCK_COLOUR } from './blockColour';

describe('blockColour', () => {
  it('converte o matiz com a mesma conta e as mesmas cores do painel (Blockly)', () => {
    for (const hue of [0, 48, 120, 206, 230, 300, 359]) {
      expect(blockColour(hue)).toBe(Blockly.utils.colour.hueToHex(hue));
    }
  });

  it('aceita o matiz como texto, como o Blockly', () => {
    expect(blockColour('230')).toBe(blockColour(230));
  });

  it('mantém as cores em hexadecimal do catálogo', () => {
    expect(blockColour('#5aa9e6')).toBe('#5aa9e6');
  });

  it('usa a cor da categoria "Outras" quando falta a cor ou ela é inválida', () => {
    expect(blockColour(undefined)).toBe(DEFAULT_BLOCK_COLOUR);
    expect(blockColour('')).toBe(DEFAULT_BLOCK_COLOUR);
    expect(blockColour('azul')).toBe(DEFAULT_BLOCK_COLOUR);
  });
});
