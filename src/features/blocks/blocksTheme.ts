import * as Blockly from 'blockly/core';

// Cores e fonte do protótipo (frame "S03 Valido" e componente "Bloco"): fundo
// color/surface, barra de rolagem color/divider e nome em Baloo 2 Bold 18px.
// O contorno e a cor do texto dos blocos ficam em `index.css`, na classe
// `.code-to-blocks-theme` que o Blockly gera a partir do nome do tema.
export const blocksTheme = Blockly.Theme.defineTheme('code-to-blocks', {
  name: 'code-to-blocks',
  base: Blockly.Themes.Classic,
  componentStyles: {
    workspaceBackgroundColour: '#ffffff',
    scrollbarColour: '#e5e8f2',
    scrollbarOpacity: 1,
  },
  // O Blockly mede a fonte em pt: 13.5pt equivalem aos 18px do protótipo.
  fontStyle: {
    family: "'Baloo 2', system-ui, sans-serif",
    weight: 'bold',
    size: 13.5,
  },
});
