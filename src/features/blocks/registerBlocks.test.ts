import * as Blockly from 'blockly/core';
import { describe, expect, it, onTestFinished, vi } from 'vitest';
import './blocklySetup';
import { registerBlocks } from './registerBlocks';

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
