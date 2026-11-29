import * as Blockly from 'blockly/core';
import * as ptBr from 'blockly/msg/pt-br';

// Textos do Blockly (rótulos de acessibilidade e avisos) em português. O
// TypeScript soma um `default` ao tipo do módulo, que só tem as mensagens.
Blockly.setLocale(ptBr as unknown as Record<string, string>);
