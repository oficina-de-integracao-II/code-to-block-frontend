import * as Blockly from 'blockly/core';
import * as ptBr from 'blockly/msg/pt-br';

// Textos do Blockly (rótulos de acessibilidade e avisos) em português. O
// TypeScript soma um `default` ao tipo do módulo, que só tem as mensagens.
Blockly.setLocale(ptBr as unknown as Record<string, string>);

// Cores do catálogo dadas por matiz (ex.: `colour: 230`) saem claras, como a
// paleta do protótipo, para o nome em color/ink ficar legível: com saturação
// 0,45 e brilho 1, todo matiz tem contraste de pelo menos 4,9:1 com o texto.
// O padrão do Blockly (brilho 0,65) deixa o matiz 230 com 2,7:1.
Blockly.utils.colour.setHsvSaturation(0.45);
Blockly.utils.colour.setHsvValue(1);
