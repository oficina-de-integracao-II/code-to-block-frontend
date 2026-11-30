import * as Blockly from 'blockly/core';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import './blocklySetup';
import { registerBlocks } from './registerBlocks';

/** Contraste (WCAG) entre a cor do bloco e o nome em color/ink (#1f2a44). */
function contrastWithInk(hex: string) {
  const luminance = (color: string) => {
    const [r, g, b] = [1, 3, 5].map((i) => {
      const channel = parseInt(color.slice(i, i + 2), 16) / 255;
      return channel <= 0.03928 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const [light, dark] = [luminance(hex), luminance('#1f2a44')].sort((a, b) => b - a);
  return (light + 0.05) / (dark + 0.05);
}

/** Cria o bloco num workspace sem tela, que é descartado ao fim do teste. */
function newBlock(type: string) {
  const workspace = new Blockly.Workspace();
  onTestFinished(() => workspace.dispose());
  return workspace.newBlock(type);
}

describe('registerBlocks', () => {
  it('registra cada tipo do catálogo com o ícone antes do nome', () => {
    registerBlocks([{ type: 'andar', message0: 'Andar();' }]);

    const [icon, name] = newBlock('andar').inputList[0].fieldRow;
    expect(icon).toBeInstanceOf(Blockly.FieldImage);
    expect(name.getText()).toBe('Andar();');
  });

  it('aceita um bloco ainda sem texto, como um rascunho da administração', () => {
    const types = registerBlocks([{ type: 'rascunho', message0: '' }]);

    expect([...types]).toEqual(['rascunho']);
    expect(newBlock('rascunho').inputList).toEqual([]);
  });

  it('devolve só os tipos cuja definição funciona e avisa sobre os demais', () => {
    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => {});
    onTestFinished(() => consoleError.mockRestore());

    const types = registerBlocks([
      { type: 'andar', message0: 'Andar();' },
      // `%1` sem `args0`: o Blockly não consegue montar o bloco.
      { type: 'girar', message0: 'Girar %1' },
    ]);

    expect([...types]).toEqual(['andar']);
    expect(consoleError).toHaveBeenCalledWith(
      'A definição do bloco "girar" no catálogo é inválida.',
      expect.any(Error),
    );
  });

  it('deixa o nome legível com a cor do catálogo dada por matiz', () => {
    // O seed do backend usa `colour: 230` em todos os blocos.
    registerBlocks([{ type: 'andar', message0: 'Andar();', colour: 230 }]);

    expect(contrastWithInk(newBlock('andar').getColour())).toBeGreaterThanOrEqual(4.5);
  });

  it('usa a cor da categoria "Outras" do protótipo quando falta `colour`', () => {
    registerBlocks([{ type: 'andar', message0: 'Andar();' }]);

    const colour = newBlock('andar').getColour();
    expect(colour).toBe('#73b948');
    expect(contrastWithInk(colour)).toBeGreaterThanOrEqual(4.5);
  });

  it('mantém as extensões que a definição do catálogo já tem', () => {
    Blockly.Extensions.register('tooltip_do_catalogo', function (this: Blockly.Block) {
      this.setTooltip('Anda para frente.');
    });

    registerBlocks([
      { type: 'andar', message0: 'Andar();', extensions: ['tooltip_do_catalogo'] },
    ]);

    const block = newBlock('andar');
    expect(block.getTooltip()).toBe('Anda para frente.');
    expect(block.inputList[0].fieldRow[0]).toBeInstanceOf(Blockly.FieldImage);
  });
});
