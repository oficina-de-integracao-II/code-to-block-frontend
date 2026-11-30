import * as Blockly from 'blockly/core';
import * as ptBr from 'blockly/msg/pt-br';
import { BLOCK_HSV } from './blockColour';

// Textos do Blockly (rótulos de acessibilidade e avisos) em português. O
// TypeScript soma um `default` ao tipo do módulo, que só tem as mensagens.
Blockly.setLocale(ptBr as unknown as Record<string, string>);

// Cores dadas por matiz saem claras, como a paleta do protótipo (ver `BLOCK_HSV`).
Blockly.utils.colour.setHsvSaturation(BLOCK_HSV.saturation);
Blockly.utils.colour.setHsvValue(BLOCK_HSV.value);
