import * as Blockly from 'blockly/core';
import blockIcon from '../../assets/icons/block-icon.svg';
import type { BlocklyBlockDefinition } from '../functions/functionsApi';

const ICON_EXTENSION = 'code_to_blocks_icon';

/**
 * Cor da categoria "Outras" do protótipo, para definições sem `colour` (o
 * campo é opcional no catálogo e, sem ele, o Blockly pinta o bloco de preto).
 */
const DEFAULT_COLOUR = '#73b948';

/** Ícone de 20px antes do nome, como no componente "Bloco" do protótipo. */
function addIcon(this: Blockly.Block) {
  this.inputList[0].insertFieldAt(0, new Blockly.FieldImage(blockIcon, 20, 20, ''));
}

/**
 * Cria cada tipo num workspace sem tela. A `blocoDefinicao` é JSON livre no
 * catálogo: uma definição com erro fica de fora, em vez de derrubar o painel
 * inteiro (RF11).
 */
function workingTypes(definitions: readonly BlocklyBlockDefinition[]) {
  const probe = new Blockly.Workspace();
  const types = new Set<string>();

  for (const { type } of definitions) {
    try {
      probe.newBlock(type);
      types.add(type);
    } catch (error) {
      console.error(`A definição do bloco "${type}" no catálogo é inválida.`, error);
    }
  }

  probe.dispose();
  return types;
}

/**
 * Registra os tipos de bloco a partir das definições do catálogo
 * (`blocoDefinicao`), acrescentando o ícone do protótipo. Devolve os tipos
 * que podem ser exibidos.
 */
export function registerBlocks(definitions: readonly BlocklyBlockDefinition[]) {
  if (!Blockly.Extensions.isRegistered(ICON_EXTENSION)) {
    Blockly.Extensions.register(ICON_EXTENSION, addIcon);
  }

  for (const { type } of definitions) {
    // O catálogo pode ser recarregado: troca a definição sem o aviso de
    // sobrescrita que o Blockly mostra no console.
    delete Blockly.Blocks[type];
  }

  Blockly.common.defineBlocksWithJsonArray(
    definitions.map((definition) => ({
      ...definition,
      colour: definition.colour ?? DEFAULT_COLOUR,
      // Mantém as extensões que a definição do catálogo já tiver.
      extensions: [
        ...(Array.isArray(definition.extensions) ? definition.extensions : []),
        ICON_EXTENSION,
      ],
    })),
  );

  return workingTypes(definitions);
}
